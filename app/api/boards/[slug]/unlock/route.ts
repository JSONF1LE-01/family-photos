import { NextResponse } from "next/server";
import { z } from "zod";
import { checkBoardPassword, getBoard } from "@/lib/server/boards";
import { body, fail } from "@/lib/server/http";
import { allow, clear } from "@/lib/server/rate";
import { clientIp, grantBoard } from "@/lib/server/session";

export async function POST(req: Request, ctx: RouteContext<"/api/boards/[slug]/unlock">) {
  const input = await body(req, z.object({ password: z.string().max(200) }));
  if (input instanceof Response) return input;
  const board = await getBoard((await ctx.params).slug);
  if (!board || board.visibility !== "private") return fail(404, "That board doesn't exist.");

  // 5 wrong guesses per board per address, then a 15 minute wait.
  const key = `${board.id}:${await clientIp()}`;
  if (!(await allow("unlock", key, 5, 15 * 60))) return fail(429, "Too many wrong passwords. Wait 15 minutes and try again.");
  if (!(await checkBoardPassword(board, input.password))) return fail(401, "That password doesn't match. Check with the person who made the board.");

  await clear("unlock", key);
  await grantBoard(board.id);
  return NextResponse.json({ ok: true });
}
