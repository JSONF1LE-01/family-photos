import { inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db, schema } from "@/lib/server/db";
import { body } from "@/lib/server/http";

const Input = z.object({ hashes: z.array(z.string().regex(/^[0-9a-f]{64}$/)).min(1).max(500) });

/** Before uploading: which of these files (by SHA-256 of their bytes) are already on the site? */
export async function POST(req: Request) {
  const input = await body(req, Input);
  if (input instanceof Response) return input;
  const rows = await db
    .select({ id: schema.photos.id, sha256: schema.photos.sha256 })
    .from(schema.photos)
    .where(inArray(schema.photos.sha256, input.hashes));
  return NextResponse.json({ existing: Object.fromEntries(rows.map((r) => [r.sha256, r.id])) });
}
