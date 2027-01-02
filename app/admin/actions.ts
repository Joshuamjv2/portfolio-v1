"use server";

import { randomUUID } from "node:crypto";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { updateTag } from "next/cache";
import { after } from "next/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { adminConfigured, createSession, destroySession, passwordMatches, requireAdmin } from "@/lib/auth";
import { CONTENT_TAG, writeContent } from "@/lib/content/store";
import { parseContent } from "@/lib/content/schema";
import { r2, r2Problem } from "@/lib/r2";
import { verifyTurnstile } from "@/lib/turnstile";
import { absoluteUrl } from "@/lib/site";

export type LoginState = { error: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  if (!adminConfigured()) return { error: "Set ADMIN_PASSWORD and SESSION_SECRET in your environment first." };
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const human = await verifyTurnstile(String(form.get("cf-turnstile-response") ?? "") || null, ip);
  if (!human) return { error: "Couldn't verify you're human. Please try again." };

  const password = String(form.get("password") ?? "");
  if (!passwordMatches(password)) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return { error: "Wrong password." };
  }
  await createSession();
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

export type SaveResult = { ok: true; savedAt: string } | { ok: false; error: string };

export async function saveContent(input: unknown): Promise<SaveResult> {
  await requireAdmin();
  try {
    const content = parseContent(input);
    await writeContent(content);
    updateTag(CONTENT_TAG); // every page that reads content re-renders with the new version
    // Visit new and updated pages once in the background, so the first real visitor
    // (or Google) gets a fully rendered page with its own title and description.
    after(async () => {
      const paths = [
        "/",
        "/blog",
        ...content.posts.filter((p) => p.published).map((p) => (p.photoProject ? `/photography/${p.photoProject}/journal/${p.slug}` : `/blog/${p.slug}`)),
        "/photography",
        ...[...content.photoProjects, ...content.series].map((s) => `/photography/${s.slug}`),
        ...content.projects.map((p) => `/projects/${p.slug}`),
      ];
      for (const path of paths) {
        await fetch(absoluteUrl(path), { headers: { "x-warmup": "1" } }).catch(() => {});
      }
    });
    return { ok: true, savedAt: new Date().toISOString() };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Save failed" };
  }
}

const ALLOWED = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
  ["image/gif", "gif"],
]);
const MAX_BYTES = 15 * 1024 * 1024;

export type UploadTicket = { ok: true; uploadUrl: string; publicUrl: string } | { ok: false; error: string };

/** Returns a short-lived signed URL so the browser uploads straight to R2 (no size limits from Vercel). */
export async function createUpload(input: { name: string; type: string; size: number; folder: "photos" | "blog" | "projects" | "music" }): Promise<UploadTicket> {
  await requireAdmin();
  const store = r2();
  if (!store) return { ok: false, error: r2Problem() };
  const ext = ALLOWED.get(input.type);
  if (!ext) return { ok: false, error: "Use a JPG, PNG, WebP, AVIF or GIF image." };
  if (!(input.size > 0 && input.size <= MAX_BYTES)) return { ok: false, error: "Images must be under 15 MB." };
  if (!["photos", "blog", "projects", "music"].includes(input.folder)) return { ok: false, error: "Bad folder" };

  const base = input.name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "image";
  const key = `${input.folder}/${new Date().getUTCFullYear()}/${randomUUID().slice(0, 8)}-${base}.${ext}`;
  const uploadUrl = await getSignedUrl(
    store.client,
    new PutObjectCommand({
      Bucket: store.bucket,
      Key: key,
      ContentType: input.type,
      ContentLength: input.size,
      CacheControl: "public, max-age=31536000, immutable",
    }),
    { expiresIn: 300 },
  );
  return { ok: true, uploadUrl, publicUrl: `${store.publicUrl}/${key}` };
}
