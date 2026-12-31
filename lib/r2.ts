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
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET;
  const dataBucket = process.env.R2_DATA_BUCKET;
  const publicUrl = process.env.NEXT_PUBLIC_R2_PUBLIC_URL?.replace(/\/$/, "");
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !dataBucket || !publicUrl) return null;
  if (dataBucket === bucket) {
    console.error("[r2] R2_DATA_BUCKET must be a different, private bucket — refusing to store private data in the public media bucket.");
    return null;
  }
  return { accountId, accessKeyId, secretAccessKey, bucket, dataBucket, publicUrl };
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
  if (!store) throw new Error("Cloudflare R2 isn't configured yet, so changes can't be saved. See the README.");
  const body = JSON.stringify(data, null, 2);
  const puts = [store.client.send(new PutObjectCommand({ Bucket: store.dataBucket, Key: key, Body: body, ContentType: "application/json" }))];
  if (backup) {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const historyKey = key.replace(/\.json$/, "").replace(/^([^/]+)\//, "$1/history/") + `-${stamp}.json`;
    puts.push(store.client.send(new PutObjectCommand({ Bucket: store.dataBucket, Key: historyKey, Body: body, ContentType: "application/json" })));
  }
  await Promise.all(puts);
}
