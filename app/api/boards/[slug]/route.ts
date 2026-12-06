import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { canEditBoard, getBoard } from "@/lib/server/boards";
import { db, schema } from "@/lib/server/db";
import { fail } from "@/lib/server/http";

/** Deleting needs the creator's edit token (sent as a header) or the admin cookie. Photos stay in the library. */
export async function DELETE(req: Request, ctx: RouteContext<"/api/boards/[slug]">) {
  const board = await getBoard((await ctx.params).slug);
  if (!board) return fail(404, "That board is already gone.");
  if (!(await canEditBoard(board, req.headers.get("x-edit-token")))) return fail(403, "Only the person who made this board can delete it.");
  await db.delete(schema.boards).where(eq(schema.boards.id, board.id));
  return NextResponse.json({ ok: true });
}
