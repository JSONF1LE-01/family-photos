import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";
import { fail } from "@/lib/server/http";
import { bucket, ensureCors, presignPut, s3 } from "@/lib/server/s3";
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
    && (await run(`Allow uploads from ${origin}`, () => ensureCors(origin)))
    && (await run("Upload a test file the way a browser does", async () => {
      // Same requests a browser makes: a CORS preflight, then the signed PUT.
      const testKey = `healthcheck/browser-${Date.now()}.txt`;
      const url = await presignPut(testKey, "text/plain");
      const pre = await fetch(url, {
        method: "OPTIONS",
        headers: { Origin: origin, "Access-Control-Request-Method": "PUT", "Access-Control-Request-Headers": "content-type" },
        signal: AbortSignal.timeout(10_000),
      });
      const preAllow = pre.headers.get("access-control-allow-origin");
      if (!pre.ok || preAllow !== origin) throw new Error(`Preflight answered ${pre.status}, allow-origin=${preAllow ?? "none"}: ${(await pre.text()).slice(0, 300)}`);
      const put = await fetch(url, {
        method: "PUT",
        headers: { Origin: origin, "Content-Type": "text/plain" },
        body: "ok",
        signal: AbortSignal.timeout(10_000),
      });
      const putAllow = put.headers.get("access-control-allow-origin");
      if (!put.ok || putAllow !== origin) throw new Error(`Upload answered ${put.status}, allow-origin=${putAllow ?? "none"}: ${(await put.text()).slice(0, 300)}`);
      await s3().send(new DeleteObjectCommand({ Bucket: bucket(), Key: testKey }));
    }));

  return NextResponse.json({ ok: steps.every((s) => s.ok), steps });
}
