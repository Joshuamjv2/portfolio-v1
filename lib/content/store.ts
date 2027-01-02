import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { readPrivateJson, writePrivateJson } from "@/lib/r2";
import { defaultContent } from "./default";
import { parseContent, type Content } from "./schema";

const CONTENT_KEY = "content/site.json";
export const CONTENT_TAG = "content";

/** Reads site content from R2 (cached until the admin saves). Falls back to the defaults. */
export async function getContent(): Promise<Content> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("max");
  const content = await readContentUncached();
  // Photos without alt text use their title, so screen readers and Google always get something.
  return { ...content, photos: content.photos.map((p) => (p.alt ? p : { ...p, alt: p.caption || "Photograph" })) };
}

export async function readContentUncached(): Promise<Content> {
  const raw = await readPrivateJson(CONTENT_KEY);
  if (!raw) return defaultContent;
  try {
    return parseContent(raw);
  } catch (err) {
    console.error("[content] saved content is invalid, falling back to defaults:", err);
    return defaultContent;
  }
}

/** Writes content to the private data bucket and keeps a timestamped backup so a bad save can be restored. */
export async function writeContent(content: Content) {
  await writePrivateJson(CONTENT_KEY, content);
}

// Helpers used across pages
/** Blog posts. Articles written for a photo project live with that project instead. */
export const publishedPosts = (c: Content) =>
  c.posts.filter((p) => p.published && !p.photoProject).sort((a, b) => b.date.localeCompare(a.date));

/** Published articles in a photo project, newest first. */
export const projectArticles = (c: Content, project: string) =>
  c.posts.filter((p) => p.published && p.photoProject === project).sort((a, b) => b.date.localeCompare(a.date));
