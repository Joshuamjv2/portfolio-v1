import "server-only";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

/**
 * Cloudflare R2 speaks the S3 API. All keys stay on the server (Vercel env vars).
 *
 * Two buckets:
 * - R2_BUCKET (media): images only. Connected to a public custom domain, so anything in it is public.
 * - R2_DATA_BUCKET (private): site content, drafts and workout data. Never connect a public domain to it.
 * Create one R2 API token with "Object Read & Write" on just these two buckets.
 */
export function r2Config() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET?.trim();
  const dataBucket = process.env.R2_DATA_BUCKET?.trim();
  const publicUrl = process.env.NEXT_PUBLIC_R2_PUBLIC_URL?.trim().replace(/\/$/, "");
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !dataBucket || !publicUrl) return null;
  if (dataBucket === bucket) {
    console.error("[r2] R2_DATA_BUCKET must be a different, private bucket — refusing to store private data in the public media bucket.");
    return null;
  }
  return { accountId, accessKeyId, secretAccessKey, bucket, dataBucket, publicUrl };
}

/** What's stopping R2 from working, in plain words. Names only, never values. Empty when it's ready. Admin only. */
export function r2Problem(): string {
  const settings = {
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID,
    R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
    R2_BUCKET: process.env.R2_BUCKET,
    R2_DATA_BUCKET: process.env.R2_DATA_BUCKET,
    NEXT_PUBLIC_R2_PUBLIC_URL: process.env.NEXT_PUBLIC_R2_PUBLIC_URL,
  };
  const missing = Object.entries(settings)
    .filter(([, value]) => !value?.trim())
    .map(([name]) => name);
  if (missing.length) return `Cloudflare R2 isn't connected. Missing: ${missing.join(", ")}. Add ${missing.length > 1 ? "them" : "it"} in Vercel, then redeploy.`;
  if (settings.R2_BUCKET?.trim() === settings.R2_DATA_BUCKET?.trim()) return "R2_BUCKET and R2_DATA_BUCKET must be two different buckets. Fix it in Vercel, then redeploy.";
  return "";
}

let client: S3Client | null = null;

export function r2() {
  const cfg = r2Config();
  if (!cfg) return null;
  client ??= new S3Client({
    region: "auto",
    // R2_ENDPOINT is only for local testing against an S3-compatible stand-in.
    endpoint: process.env.R2_ENDPOINT || `https://${cfg.accountId}.r2.cloudflarestorage.com`,
    forcePathStyle: Boolean(process.env.R2_ENDPOINT),
    credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
    // Without this the SDK signs upload links with the checksum of an empty file, and R2 rejects the real one.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return { client, ...cfg };
}

/** Reads a JSON document from the private data bucket. Returns null if R2 isn't set up or the key doesn't exist. */
export async function readPrivateJson(key: string): Promise<unknown | null> {
  const store = r2();
  if (!store) return null;
  try {
    const res = await store.client.send(new GetObjectCommand({ Bucket: store.dataBucket, Key: key }));
    const raw = await res.Body?.transformToString();
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    if ((err as { name?: string }).name !== "NoSuchKey") console.error(`[r2] read ${key} failed:`, err);
    return null;
  }
}

/** Writes a JSON document to the private data bucket, plus a timestamped backup under history/. */
export async function writePrivateJson(key: string, data: unknown, { backup = true } = {}) {
  const store = r2();
  if (!store) throw new Error(r2Problem());
  const body = JSON.stringify(data, null, 2);
  const puts = [store.client.send(new PutObjectCommand({ Bucket: store.dataBucket, Key: key, Body: body, ContentType: "application/json" }))];
  if (backup) {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const historyKey = key.replace(/\.json$/, "").replace(/^([^/]+)\//, "$1/history/") + `-${stamp}.json`;
    puts.push(store.client.send(new PutObjectCommand({ Bucket: store.dataBucket, Key: historyKey, Body: body, ContentType: "application/json" })));
  }
  await Promise.all(puts);
}
