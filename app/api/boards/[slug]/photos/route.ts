import { NextResponse } from "next/server";
import { z } from "zod";
import { canUseBoard, getBoard, setPhotos } from "@/lib/server/boards";
import { body, fail } from "@/lib/server/http";
import { visiblePhotoIds } from "@/lib/server/photos";

const Input = z.object({ photoIds: z.array(z.string().uuid()).min(1).max(500), on: z.boolean() });

/** Save photos to a board, or take them off. Anyone who can see a board can change what's on it. */
export async function POST(req: Request, ctx: RouteContext<"/api/boards/[slug]/photos">) {
  const input = await body(req, Input);
  if (input instanceof Response) return input;
  const board = await getBoard((await ctx.params).slug);
  if (!board) return fail(404, "That board doesn't exist.");
  if (!(await canUseBoard(board))) return fail(403, "Unlock this private board first.");
  const visible = await visiblePhotoIds(input.photoIds);
  await setPhotos(board, input.photoIds.filter((id) => visible.has(id)), input.on);
  return NextResponse.json({ ok: true });
}
