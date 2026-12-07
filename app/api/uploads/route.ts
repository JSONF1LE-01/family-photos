import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { MAX_UPLOAD_BYTES } from "@/lib/types";
import { canUseBoard, getBoard } from "@/lib/server/boards";
import { body, fail } from "@/lib/server/http";
import { allow } from "@/lib/server/rate";
import { ensureCors, presignPut } from "@/lib/server/s3";
import { clientIp, isAdmin } from "@/lib/server/session";

const Input = z.object({
  files: z.array(z.object({ name: z.string().max(200), size: z.number().int().positive(), type: z.string() })).min(1).max(50),
  boardSlug: z.string().optional(),
  toGallery: z.boolean().optional(),
});

/** Step 1 of an upload: hand out one-time signed URLs so files go straight to storage, not through Vercel. */
export async function POST(req: Request) {
  const input = await body(req, Input);
  if (input instanceof Response) return input;

  const admin = await isAdmin();
  if (input.toGallery && !admin) return fail(403, "Only the site owner can add to the main gallery.");
  if (!input.toGallery) {
    const board = input.boardSlug ? await getBoard(input.boardSlug) : null;
    if (!board) return fail(400, "Pick a board for these photos.");
    if (!(await canUseBoard(board))) return fail(403, "Unlock this private board before adding photos to it.");
  }
  if (!admin && !(await allow("upload", await clientIp(), 200, 3600))) return fail(429, "That's a lot of uploads for one hour. Try again a little later.");

  for (const f of input.files) {
    if (!["image/jpeg", "image/png"].includes(f.type)) return fail(400, `${f.name} isn't a JPG or PNG.`);
    if (f.size > MAX_UPLOAD_BYTES) return fail(400, `${f.name} is over 50 MB.`);
  }

  try {
    await ensureCors(req.headers.get("origin") ?? new URL(req.url).origin);
  } catch (e) {
    console.error("storage unreachable", e);
    return fail(502, "Can't reach the photo storage right now. Check that the TrueNAS server is on.");
  }

  const uploads = await Promise.all(input.files.map(async (f) => {
    const key = `incoming/${randomUUID()}`;
    return { name: f.name, key, url: await presignPut(key, f.type) };
  }));
  return NextResponse.json({ uploads });
}
