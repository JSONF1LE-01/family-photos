import { boardPhotos, canUseBoard, getBoard } from "@/lib/server/boards";
import { fail } from "@/lib/server/http";
import { zipResponse } from "@/lib/server/zip";

export const maxDuration = 300;

export async function GET(_req: Request, ctx: RouteContext<"/api/boards/[slug]/zip">) {
  const board = await getBoard((await ctx.params).slug);
  if (!board) return fail(404, "That board doesn't exist.");
  if (!(await canUseBoard(board))) return fail(403, "Unlock this private board first.");
  const rows = await boardPhotos(board);
  if (!rows.length) return fail(404, "This board has no photos yet.");
  return zipResponse(rows, board.slug);
}
