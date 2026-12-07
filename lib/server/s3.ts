import "server-only";
import { DeleteObjectsCommand, GetBucketCorsCommand, GetObjectCommand, PutBucketCorsCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { Readable } from "node:stream";
import { env } from "./env";

// Works with Cloudflare R2 today and Garage on TrueNAS later: only the env values change.
let client: S3Client | undefined;
export function s3() {
  client ??= new S3Client({
    endpoint: env.s3Endpoint,
    region: env.s3Region,
    forcePathStyle: true,
    credentials: { accessKeyId: env.s3AccessKeyId, secretAccessKey: env.s3SecretAccessKey },
    // R2 and Garage don't need the newer default checksums; turning them off keeps presigned PUTs simple.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
    // Fail fast with a clear error when the home server can't be reached, instead of hanging.
    maxAttempts: 2,
    requestHandler: { connectionTimeout: 5_000, requestTimeout: 30_000 },
  });
  return client;
}

export const bucket = () => env.s3Bucket;

export async function presignPut(key: string, contentType: string, expiresIn = 900) {
  return getSignedUrl(s3(), new PutObjectCommand({ Bucket: bucket(), Key: key, ContentType: contentType }), { expiresIn });
}

export async function presignGet(key: string, opts: { downloadName?: string; expiresIn?: number } = {}) {
  return getSignedUrl(
    s3(),
    new GetObjectCommand({
      Bucket: bucket(),
      Key: key,
      ResponseContentDisposition: opts.downloadName ? `attachment; filename="${opts.downloadName.replace(/["\\]/g, "")}"` : undefined,
      ResponseCacheControl: "private, max-age=3600",
    }),
    { expiresIn: opts.expiresIn ?? 3600 },
  );
}

export async function head(key: string) {
  return s3().send(new HeadObjectCommand({ Bucket: bucket(), Key: key }));
}

export async function getBuffer(key: string, maxBytes: number): Promise<Buffer> {
  const res = await s3().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
  if ((res.ContentLength ?? 0) > maxBytes) throw new Error("too_large");
  return Buffer.from(await res.Body!.transformToByteArray());
}

export async function getStream(key: string): Promise<Readable> {
  const res = await s3().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
  return res.Body as Readable;
}

export async function put(key: string, body: Buffer, contentType: string) {
  await s3().send(new PutObjectCommand({ Bucket: bucket(), Key: key, Body: body, ContentType: contentType, CacheControl: "private, max-age=31536000, immutable" }));
}

export async function remove(keys: string[]) {
  if (!keys.length) return;
  await s3().send(new DeleteObjectsCommand({ Bucket: bucket(), Delete: { Objects: keys.map((Key) => ({ Key })) } }));
}

/**
 * Browsers upload straight to the bucket, so the bucket must allow this site's address (CORS).
 * Adds the address the first time it's seen, keeping any addresses already allowed.
 */
const corsReady = new Set<string>();
export async function ensureCors(origin: string) {
  if (corsReady.has(origin)) return;
  let origins: string[] = [];
  let oneEach = true;
  try {
    const rules = (await s3().send(new GetBucketCorsCommand({ Bucket: bucket() }))).CORSRules ?? [];
    origins = rules.flatMap((r) => r.AllowedOrigins ?? []);
    oneEach = rules.every((r) => r.AllowedOrigins?.length === 1);
  } catch { /* no CORS set yet */ }
  if (!origins.includes(origin) || !oneEach) {
    origins = [...new Set([...origins, origin, "http://localhost:3000"])];
    await s3().send(new PutBucketCorsCommand({
      Bucket: bucket(),
      // One rule per address: Garage echoes a rule's whole origin list, and browsers only accept a single origin.
      CORSConfiguration: { CORSRules: origins.map((o) => ({ AllowedOrigins: [o], AllowedMethods: ["PUT", "GET", "HEAD"], AllowedHeaders: ["*"], MaxAgeSeconds: 3600 })) },
    }));
  }
  corsReady.add(origin);
}
