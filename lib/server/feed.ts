import "server-only";
import { desc, eq, inArray, or } from "drizzle-orm";
import type { FeedItem, FeedPhoto } from "../types";
import { listPublicBoards } from "./boards";
import { db, schema } from "./db";
import { toPhoto } from "./photos";

const BOARD_EVERY = 7;

/**
 * The home page: every gallery photo plus every photo on a public board, newest first,
 * with public boards mixed in every few photos.
 */
export async function listFeed(): Promise<FeedItem[]> {
  const links = await db
    .select({ photoId: schema.boardPhotos.photoId, slug: schema.boards.slug, name: schema.boards.name })
    .from(schema.boardPhotos)
    .innerJoin(schema.boards, eq(schema.boards.id, schema.boardPhotos.boardId))
    .where(eq(schema.boards.visibility, "public"))
    .orderBy(desc(schema.boardPhotos.addedAt));
  const boardOf = new Map<string, { slug: string; name: string }>();
  for (const l of links) if (!boardOf.has(l.photoId)) boardOf.set(l.photoId, { slug: l.slug, name: l.name });

  const ids = [...boardOf.keys()];
  const rows = await db
    .select()
    .from(schema.photos)
    .where(ids.length ? or(eq(schema.photos.source, "owner"), inArray(schema.photos.id, ids)) : eq(schema.photos.source, "owner"))
    .orderBy(desc(schema.photos.createdAt));
  const photos: FeedPhoto[] = rows.map((r) => ({ photo: toPhoto(r), board: boardOf.get(r.id) ?? null, inGallery: r.source === "owner" }));

  const boards = (await listPublicBoards()).filter((b) => b.photoCount > 0);
  const items: FeedItem[] = [];
  let b = 0;
  photos.forEach((p, i) => {
    items.push({ kind: "photo", item: p });
    if ((i + 1) % BOARD_EVERY === 0 && b < boards.length) items.push({ kind: "board", board: boards[b++] });
  });
  while (b < boards.length) items.push({ kind: "board", board: boards[b++] });
  return items;
}
