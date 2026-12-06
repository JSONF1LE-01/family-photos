import { NextResponse } from "next/server";
import { revokeAdmin } from "@/lib/server/session";

export async function POST() {
  await revokeAdmin();
  return NextResponse.json({ ok: true });
}
