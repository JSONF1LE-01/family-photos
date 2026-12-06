import { NextResponse } from "next/server";
import { z } from "zod";
import { body, fail } from "@/lib/server/http";
import { allow } from "@/lib/server/rate";
import { checkAdminPassword, clientIp, grantAdmin } from "@/lib/server/session";

export async function POST(req: Request) {
  const input = await body(req, z.object({ password: z.string().max(200) }));
  if (input instanceof Response) return input;
  if (!(await allow("admin", await clientIp(), 5, 15 * 60))) return fail(429, "Too many tries. Wait 15 minutes.");
  if (!checkAdminPassword(input.password)) return fail(401, "Wrong password.");
  await grantAdmin();
  return NextResponse.json({ ok: true });
}
