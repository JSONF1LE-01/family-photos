import { NextResponse } from "next/server";
import { z } from "zod";
import { createBoard, saveTargets } from "@/lib/server/boards";
import { body, fail } from "@/lib/server/http";
import { allow } from "@/lib/server/rate";
import { clientIp, grantBoard, isAdmin } from "@/lib/server/session";

/** Boards this visitor can save the given photos to. */
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("photoIds") || "").split(",").filter((s) => /^[0-9a-f-]{36}$/i.test(s));
  return NextResponse.json({ boards: await saveTargets(ids) });
}

const Input = z.object({
  name: z.string().trim().min(1, "Give the board a name.").max(60),
  description: z.string().trim().max(300).default(""),
  createdByName: z.string().trim().max(60).default(""),
  visibility: z.enum(["public", "private"]),
  password: z.string().max(200).optional(),
});

export async function POST(req: Request) {
  const input = await body(req, Input);
  if (input instanceof Response) return input;
  if (input.visibility === "private" && (input.password?.length ?? 0) < 8) return fail(400, "Private boards need a password of at least 8 characters.");
  if (!(await isAdmin()) && !(await allow("board", await clientIp(), 20, 3600))) return fail(429, "Too many new boards in the last hour. Try again later.");

  const { board, editToken } = await createBoard({ ...input, createdByName: input.createdByName || "Someone" });
  if (board.visibility === "private") await grantBoard(board.id);
  return NextResponse.json({ slug: board.slug, editToken });
}
