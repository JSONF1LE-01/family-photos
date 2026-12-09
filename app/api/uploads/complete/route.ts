import { NextResponse } from "next/server";
import { z } from "zod";
import { MAX_UPLOAD_BYTES } from "@/lib/types";
import { canUseBoard, getBoard, setPhotos } from "@/lib/server/boards";
import { body, fail } from "@/lib/server/http";
import { ingest, RejectedUpload, toPhoto } from "@/lib/server/photos";
import { getBuffer, remove } from "@/lib/server/s3";
import { isAdmin } from "@/lib/server/session";

export const maxDuration = 120;

const Input = z.object({
  key: z.string().regex(/^incoming\/[0-9a-f-]{36}$/),
  name: z.string().max(200),
  boardSlug: z.string().optional(),
  toGallery: z.boolean().optional(),
  album: z.string().max(80).optional(),
  uploadedByName: z.string().max(60).optional(),
  lastModified: z.number().optional(),
});

/** Step 2: check the uploaded file, make the thumbnail and web copy, and record it. */
export async function POST(req: Request) {
  const input = await body(req, Input);
  if (input instanceof Response) return input;

  const admin = await isAdmin();
  if (input.toGallery && !admin) return fail(403, "Only the site owner can add to the main gallery.");
  const board = input.boardSlug ? await getBoard(input.boardSlug) : null;
  if (!input.toGallery && (!board || !(await canUseBoard(board)))) return fail(403, "You can't add photos to that board.");

  try {
    const buf = await getBuffer(input.key, MAX_UPLOAD_BYTES).catch((e) => {
      throw new RejectedUpload(e instanceof Error && e.message === "too_large" ? "That file is over 50 MB." : "The upload didn't finish. Try it again.");
    });
    const { photo, duplicate } = await ingest(buf, {
      fileName: input.name,
      source: input.toGallery ? "owner" : "guest",
      album: input.toGallery ? input.album : null,
      uploadedByName: input.uploadedByName || null,
      takenAt: input.lastModified ? new Date(input.lastModified) : null,
    });
    if (board) await setPhotos(board, [photo.id], true);
    return NextResponse.json({ photo: toPhoto(photo), duplicate });
  } catch (e) {
    if (e instanceof RejectedUpload) return fail(400, e.message);
    throw e;
  } finally {
    await remove([input.key]).catch(() => {});
  }
}
