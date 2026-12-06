import "server-only";
import { hash, verify } from "@node-rs/argon2";
import { and, asc, count, desc, eq, inArray } from "drizzle-orm";
import type { BoardSummary, SaveTarget } from "../types";
import { db, schema } from "./db";
import type { BoardRow } from "./db/schema";
import { toPhoto } from "./photos";
import { hasBoard, hashEditToken, isAdmin, newEditToken, unlockedBoardIds } from "./session";

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 48) || "board";

export async function getBoard(slug: string) {
  return db.query.boards.findFirst({ where: eq(schema.boards.slug, slug) }) ?? null;
}

/** True when this visitor may see the board's photos and add to it. */
export async function canUseBoard(board: BoardRow) {
  return board.visibility === "public" || (await hasBoard(board.id)) || (await isAdmin());
}

async function summaries(rows: BoardRow[], withCovers: boolean): Promise<BoardSummary[]> {
  if (!rows.length) return [];
  const ids = rows.map((b) => b.id);
  const counts = await db.select({ boardId: schema.boardPhotos.boardId, n: count() }).from(schema.boardPhotos)
    .where(inArray(schema.boardPhotos.boardId, ids)).groupBy(schema.boardPhotos.boardId);
  const covers = withCovers
    ? await db.select({ boardId: schema.boardPhotos.boardId, photo: schema.photos }).from(schema.boardPhotos)
        .innerJoin(schema.photos, eq(schema.photos.id, schema.boardPhotos.photoId))
        .where(inArray(schema.boardPhotos.boardId, ids)).orderBy(desc(schema.boardPhotos.addedAt))
    : [];
  return rows.map((b) => ({
    slug: b.slug,
    name: b.name,
    description: b.description,
    visibility: b.visibility,
    createdByName: b.createdByName,
    photoCount: counts.find((c) => c.boardId === b.id)?.n ?? 0,
    covers: covers.filter((c) => c.boardId === b.id).slice(0, 3).map((c) => toPhoto(c.photo)),
  }));
}

export async function listPublicBoards() {
  const rows = await db.select().from(schema.boards).where(eq(schema.boards.visibility, "public")).orderBy(desc(schema.boards.createdAt));
  return summaries(rows, true);
}

/** Private boards by name only, plus whether this visitor has unlocked each. Covers are never sent. */
export async function listPrivateBoards() {
  const rows = await db.select().from(schema.boards).where(eq(schema.boards.visibility, "private")).orderBy(asc(schema.boards.name));
  const open = new Set(await unlockedBoardIds(rows.map((b) => b.id)));
  const admin = await isAdmin();
  return (await summaries(rows, false)).map((s, i) => ({ ...s, unlocked: admin || open.has(rows[i].id) }));
}

export async function boardPhotos(board: BoardRow) {
  const rows = await db.select({ photo: schema.photos }).from(schema.boardPhotos)
    .innerJoin(schema.photos, eq(schema.photos.id, schema.boardPhotos.photoId))
    .where(eq(schema.boardPhotos.boardId, board.id)).orderBy(desc(schema.boardPhotos.addedAt));
  return rows.map((r) => r.photo);
}

/** Boards this visitor can save to, flagged when every given photo is already on it. */
export async function saveTargets(photoIds: string[]): Promise<SaveTarget[]> {
  const rows = await db.select().from(schema.boards).orderBy(asc(schema.boards.name));
  const admin = await isAdmin();
  const open = new Set(await unlockedBoardIds(rows.filter((b) => b.visibility === "private").map((b) => b.id)));
  const usable = rows.filter((b) => b.visibility === "public" || admin || open.has(b.id));
  const links = photoIds.length && usable.length
    ? await db.select().from(schema.boardPhotos).where(and(inArray(schema.boardPhotos.boardId, usable.map((b) => b.id)), inArray(schema.boardPhotos.photoId, photoIds)))
    : [];
  return usable.map((b) => ({
    slug: b.slug,
    name: b.name,
    visibility: b.visibility,
    hasAll: photoIds.length > 0 && photoIds.every((p) => links.some((l) => l.boardId === b.id && l.photoId === p)),
  }));
}

export async function createBoard(input: { name: string; description: string; createdByName: string; visibility: "public" | "private"; password?: string }) {
  const base = slugify(input.name);
  let slug = base;
  for (let i = 2; await getBoard(slug); i++) slug = `${base}-${i}`;
  const editToken = newEditToken();
  const [board] = await db.insert(schema.boards).values({
    slug,
    name: input.name,
    description: input.description,
    createdByName: input.createdByName,
    visibility: input.visibility,
    passwordHash: input.visibility === "private" ? await hash(input.password!) : null,
    editTokenHash: hashEditToken(editToken),
  }).returning();
  return { board, editToken };
}

export async function checkBoardPassword(board: BoardRow, password: string) {
  if (!board.passwordHash) return false;
  try { return await verify(board.passwordHash, password); } catch { return false; }
}

export async function setPhotos(board: BoardRow, photoIds: string[], on: boolean) {
  if (!photoIds.length) return;
  if (on) {
    await db.insert(schema.boardPhotos).values(photoIds.map((photoId) => ({ boardId: board.id, photoId }))).onConflictDoNothing();
  } else {
    await db.delete(schema.boardPhotos).where(and(eq(schema.boardPhotos.boardId, board.id), inArray(schema.boardPhotos.photoId, photoIds)));
  }
}

export async function canEditBoard(board: BoardRow, editToken: string | null) {
  return (await isAdmin()) || (!!editToken && hashEditToken(editToken) === board.editTokenHash);
}
