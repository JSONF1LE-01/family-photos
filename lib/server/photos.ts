import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { and, desc, eq, inArray, isNotNull } from "drizzle-orm";
import sharp from "sharp";
import type { Photo } from "../types";
import { db, schema } from "./db";
import type { PhotoRow } from "./db/schema";
import { isAdmin, unlockedBoardIds } from "./session";
import * as store from "./s3";

export const toPhoto = (r: PhotoRow): Photo => ({
  id: r.id,
  title: r.title,
  album: r.album,
  width: r.width,
  height: r.height,
  bytes: r.bytes,
  mime: r.mime,
  fileName: r.fileName,
  takenAt: r.takenAt?.toISOString() ?? null,
  uploadedByName: r.uploadedByName,
});

/** Checks the real file contents, not the name, so renamed RAW or HEIC files are refused. */
export function sniff(buf: Buffer): "image/jpeg" | "image/png" | null {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  return null;
}

export const titleFromFile = (name: string) =>
  name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim() || "Untitled";

export class RejectedUpload extends Error {}

/**
 * Stores one image: original untouched, plus a 2048 px web copy and a 640 px thumbnail
 * (both WebP, rotated upright, all metadata including GPS stripped).
 * Returns the existing photo when the same file was uploaded before.
 */
export async function ingest(buf: Buffer, meta: {
  fileName: string;
  source: "owner" | "guest";
  title?: string;
  album?: string | null;
  uploadedByName?: string | null;
  takenAt?: Date | null;
}): Promise<{ photo: PhotoRow; duplicate: boolean }> {
  const mime = sniff(buf);
  if (!mime) throw new RejectedUpload("Only JPG and PNG files can be uploaded.");

  const sha256 = createHash("sha256").update(buf).digest("hex");
  const existing = await db.query.photos.findFirst({ where: eq(schema.photos.sha256, sha256) });
  if (existing) return { photo: existing, duplicate: true };

  let info: Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;
  try {
    info = await sharp(buf).metadata();
  } catch {
    throw new RejectedUpload("That file looks damaged and couldn't be read.");
  }
  const rotated = (info.orientation ?? 1) >= 5;
  const width = rotated ? info.height! : info.width!;
  const height = rotated ? info.width! : info.height!;

  const [web, thumb] = await Promise.all([
    sharp(buf).rotate().resize(2048, 2048, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer(),
    sharp(buf).rotate().resize(640, 640, { fit: "inside", withoutEnlargement: true }).webp({ quality: 74 }).toBuffer(),
  ]);

  const id = randomUUID();
  const ext = mime === "image/png" ? "png" : "jpg";
  const keys = { originalKey: `originals/${id}.${ext}`, webKey: `web/${id}.webp`, thumbKey: `thumbs/${id}.webp` };
  await Promise.all([
    store.put(keys.originalKey, buf, mime),
    store.put(keys.webKey, web, "image/webp"),
    store.put(keys.thumbKey, thumb, "image/webp"),
  ]);

  const [photo] = await db.insert(schema.photos).values({
    id,
    ...keys,
    fileName: meta.fileName.replace(/[^\w.\- ]+/g, "_").slice(0, 120) || `${id}.${ext}`,
    mime,
    width,
    height,
    bytes: buf.length,
    sha256,
    title: (meta.title || titleFromFile(meta.fileName)).slice(0, 120),
    album: meta.album?.slice(0, 80) || null,
    uploadedByName: meta.uploadedByName?.slice(0, 60) || null,
    source: meta.source,
    takenAt: meta.takenAt ?? null,
  }).returning();
  return { photo, duplicate: false };
}

export async function listGallery() {
  const rows = await db.select().from(schema.photos).where(eq(schema.photos.source, "owner")).orderBy(desc(schema.photos.createdAt));
  return rows.map(toPhoto);
}

export async function listAlbums() {
  const rows = await db.selectDistinct({ album: schema.photos.album }).from(schema.photos)
    .where(and(eq(schema.photos.source, "owner"), isNotNull(schema.photos.album)));
  return rows.map((r) => r.album!).sort();
}

/** Owner photos are public. A guest photo is visible when it sits on a public board or on a private board this visitor unlocked. */
export async function visiblePhotoIds(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  if (await isAdmin()) return new Set(ids);
  const rows = await db.select({ id: schema.photos.id, source: schema.photos.source }).from(schema.photos).where(inArray(schema.photos.id, ids));
  const ok = new Set(rows.filter((r) => r.source === "owner").map((r) => r.id));
  const guest = rows.filter((r) => r.source === "guest").map((r) => r.id);
  if (guest.length) {
    const links = await db
      .select({ photoId: schema.boardPhotos.photoId, boardId: schema.boards.id, visibility: schema.boards.visibility })
      .from(schema.boardPhotos)
      .innerJoin(schema.boards, eq(schema.boards.id, schema.boardPhotos.boardId))
      .where(inArray(schema.boardPhotos.photoId, guest));
    const unlocked = new Set(await unlockedBoardIds([...new Set(links.filter((l) => l.visibility === "private").map((l) => l.boardId))]));
    for (const l of links) if (l.visibility === "public" || unlocked.has(l.boardId)) ok.add(l.photoId);
  }
  return ok;
}

export async function getVisiblePhoto(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const row = await db.query.photos.findFirst({ where: eq(schema.photos.id, id) });
  if (!row) return null;
  return (await visiblePhotoIds([id])).has(id) ? row : null;
}

export async function deletePhoto(id: string) {
  const [row] = await db.delete(schema.photos).where(eq(schema.photos.id, id)).returning();
  if (row) await store.remove([row.originalKey, row.webKey, row.thumbKey]);
  return !!row;
}
