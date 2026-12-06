import { NextResponse } from "next/server";
import { fail } from "@/lib/server/http";
import { deletePhoto } from "@/lib/server/photos";
import { isAdmin } from "@/lib/server/session";

export async function DELETE(_req: Request, ctx: RouteContext<"/api/photos/[id]">) {
  if (!(await isAdmin())) return fail(403, "Only the site owner can delete photos.");
  const { id } = await ctx.params;
  return (await deletePhoto(id)) ? NextResponse.json({ ok: true }) : fail(404, "That photo is already gone.");
}
