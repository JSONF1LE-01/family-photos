import { DeleteObjectCommand, GetObjectCommand, PutBucketCorsCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";
import { fail } from "@/lib/server/http";
import { bucket, s3 } from "@/lib/server/s3";
import { isAdmin } from "@/lib/server/session";

/**
 * One-click storage setup from /admin: lets this site's address upload straight to the bucket (CORS),
 * then writes, reads and deletes a small test file so you know the connection works.
 */
export async function POST(req: Request) {
  if (!(await isAdmin())) return fail(403, "Sign in first.");
  const origin = new URL(req.url).origin;
  const steps: { step: string; ok: boolean; detail?: string }[] = [];
  const run = async (step: string, fn: () => Promise<unknown>) => {
    try { await fn(); steps.push({ step, ok: true }); return true; }
    catch (e) { steps.push({ step, ok: false, detail: (e as Error).name + ": " + (e as Error).message }); return false; }
  };

  const key = `healthcheck/${Date.now()}.txt`;
  (await run("Reach the storage and write a test file", () => s3().send(new PutObjectCommand({ Bucket: bucket(), Key: key, Body: "ok", ContentType: "text/plain" }))))
    && (await run("Read the test file back", async () => {
      const r = await s3().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
      if ((await r.Body!.transformToString()) !== "ok") throw new Error("The file came back different.");
    }))
    && (await run("Delete the test file", () => s3().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }))))
    && (await run(`Allow uploads from ${origin}`, () => s3().send(new PutBucketCorsCommand({
      Bucket: bucket(),
      CORSConfiguration: { CORSRules: [{ AllowedOrigins: [origin, "http://localhost:3000"], AllowedMethods: ["PUT", "GET", "HEAD"], AllowedHeaders: ["*"], MaxAgeSeconds: 3600 }] },
    }))));

  return NextResponse.json({ ok: steps.every((s) => s.ok), steps });
}
