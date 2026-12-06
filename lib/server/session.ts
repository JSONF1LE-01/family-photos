import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { env } from "./env";

const DAY = 86_400;
const sign = (value: string) => createHmac("sha256", env.sessionSecret).update(value).digest("base64url");

function makeToken(subject: string, maxAge: number) {
  const exp = Math.floor(Date.now() / 1000) + maxAge;
  return `${exp}.${sign(`${subject}.${exp}`)}`;
}

function checkToken(subject: string, token: string | undefined) {
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  const want = Buffer.from(sign(`${subject}.${exp}`));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}

const cookieOpts = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge,
});

/** Private boards: an unlock cookie per board, valid 30 days. */
const boardCookie = (boardId: string) => `ub_${boardId.replace(/-/g, "")}`;

export async function grantBoard(boardId: string) {
  (await cookies()).set(boardCookie(boardId), makeToken(`board:${boardId}`, 30 * DAY), cookieOpts(30 * DAY));
}

export async function hasBoard(boardId: string) {
  return checkToken(`board:${boardId}`, (await cookies()).get(boardCookie(boardId))?.value);
}

/** Every private board id this visitor has unlocked. */
export async function unlockedBoardIds(candidateIds: string[]) {
  const jar = await cookies();
  return candidateIds.filter((id) => checkToken(`board:${id}`, jar.get(boardCookie(id))?.value));
}

/** Admin: one cookie, valid 14 days. */
export async function grantAdmin() {
  (await cookies()).set("adm", makeToken("admin", 14 * DAY), cookieOpts(14 * DAY));
}
export async function revokeAdmin() {
  (await cookies()).delete("adm");
}
export async function isAdmin() {
  return checkToken("admin", (await cookies()).get("adm")?.value);
}

export function checkAdminPassword(password: string) {
  const a = createHash("sha256").update(password).digest();
  const b = createHash("sha256").update(env.adminPassword).digest();
  return timingSafeEqual(a, b);
}

export const newEditToken = () => randomBytes(24).toString("base64url");
export const hashEditToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}
