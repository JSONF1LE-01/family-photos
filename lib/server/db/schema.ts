import { index, integer, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const photos = pgTable("photos", {
  id: uuid("id").primaryKey().defaultRandom(),
  originalKey: text("original_key").notNull(),
  webKey: text("web_key").notNull(),
  thumbKey: text("thumb_key").notNull(),
  fileName: text("file_name").notNull(),
  mime: text("mime", { enum: ["image/jpeg", "image/png"] }).notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  bytes: integer("bytes").notNull(),
  sha256: text("sha256").notNull().unique(),
  title: text("title").notNull(),
  album: text("album"),
  takenAt: timestamp("taken_at", { withTimezone: true }),
  uploadedByName: text("uploaded_by_name"),
  /** "owner" photos make up the main gallery; "guest" photos only show on their boards. */
  source: text("source", { enum: ["owner", "guest"] }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("photos_source_created_idx").on(t.source, t.createdAt)]);

export const boards = pgTable("boards", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  visibility: text("visibility", { enum: ["public", "private"] }).notNull(),
  /** Argon2id hash; null for public boards. */
  passwordHash: text("password_hash"),
  /** SHA-256 of the creator's edit token. */
  editTokenHash: text("edit_token_hash").notNull(),
  createdByName: text("created_by_name").notNull(),
  /** Filled in once accounts exist (phase 4). */
  ownerUserId: uuid("owner_user_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const boardPhotos = pgTable("board_photos", {
  boardId: uuid("board_id").notNull().references(() => boards.id, { onDelete: "cascade" }),
  photoId: uuid("photo_id").notNull().references(() => photos.id, { onDelete: "cascade" }),
  addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.boardId, t.photoId] }), index("board_photos_photo_idx").on(t.photoId)]);

/** Shared counter for rate limits (password guesses, uploads, board creation). */
export const rateEvents = pgTable("rate_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: text("kind").notNull(),
  key: text("key").notNull(),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("rate_events_lookup_idx").on(t.kind, t.key, t.at)]);

export type PhotoRow = typeof photos.$inferSelect;
export type BoardRow = typeof boards.$inferSelect;
