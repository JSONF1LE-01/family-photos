import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";

export const fail = (status: number, message: string) => NextResponse.json({ error: message }, { status });

export async function body<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T> | Response> {
  let json: unknown;
  try { json = await req.json(); } catch { return fail(400, "The request wasn't valid JSON."); }
  const parsed = schema.safeParse(json);
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? "Some details were missing.");
  return parsed.data;
}
