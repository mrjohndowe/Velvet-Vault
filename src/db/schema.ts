import {
  sqliteTable, text, integer, real,
  primaryKey, index, uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  parentId: integer("parent_id"),
});

export const videos = sqliteTable("videos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  altTitle: text("alt_title"),
  fileName: text("file_name").notNull(),
  filePath: text("file_path").notNull(),
  fileExt: text("file_ext").notNull(),
  format: text("format"),
  sizeBytes: integer("size_bytes").notNull().default(0),
  durationSec: real("duration_sec"),
  width: integer("width"),
  height: integer("height"),
  fps: real("fps"),
  codec: text("codec"),
  dateAdded: integer("date_added", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  recordedAt: integer("recorded_at", { mode: "timestamp_ms" }),
  fileModifiedAt: integer("file_modified_at", { mode: "timestamp_ms" }),
  lastMetaCheck: integer("last_meta_check", { mode: "timestamp_ms" }),
  categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
  studio: text("studio"),
  performers: text("performers"),
  source: text("source"),
  rating: integer("rating").notNull().default(0),
  review: text("review"),
  description: text("description"),
  privateNotes: text("private_notes"),
  favorite: integer("favorite", { mode: "boolean" }).notNull().default(false),
  bookmarked: integer("bookmarked", { mode: "boolean" }).notNull().default(false),
  watchStatus: text("watch_status").notNull().default("unwatched"),
  lastWatchedAt: integer("last_watched_at", { mode: "timestamp_ms" }),
  watchCount: integer("watch_count").notNull().default(0),
  progressSec: real("progress_sec").notNull().default(0),
  missing: integer("missing", { mode: "boolean" }).notNull().default(false),
  hash: text("hash"),
  privacy: text("privacy").notNull().default("standard"),
  contentWarnings: text("content_warnings"),
}, (t) => [
  uniqueIndex("videos_path_uq").on(t.filePath),
  index("videos_title_idx").on(t.title),
  index("videos_file_name_idx").on(t.fileName),
  index("videos_category_idx").on(t.categoryId),
  index("videos_status_idx").on(t.watchStatus),
  index("videos_size_idx").on(t.sizeBytes),
  index("videos_duration_idx").on(t.durationSec),
  index("videos_added_idx").on(t.dateAdded),
  index("videos_rating_idx").on(t.rating),
  index("videos_hash_idx").on(t.hash),
  index("videos_missing_idx").on(t.missing),
]);

export const tags = sqliteTable("tags", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
}, (t) => [uniqueIndex("tags_name_uq").on(t.name)]);

export const videoTags = sqliteTable("video_tags", {
  videoId: integer("video_id").notNull().references(() => videos.id, { onDelete: "cascade" }),
  tagId: integer("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.videoId, t.tagId] })]);

export const collections = sqliteTable("collections", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  description: text("description"),
  kind: text("kind").notNull().default("collection"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const collectionVideos = sqliteTable("collection_videos", {
  collectionId: integer("collection_id").notNull().references(() => collections.id, { onDelete: "cascade" }),
  videoId: integer("video_id").notNull().references(() => videos.id, { onDelete: "cascade" }),
  position: integer("position").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.collectionId, t.videoId] })]);

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value", { mode: "json" }).notNull(),
});

export const auditLog = sqliteTable("audit_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ts: integer("ts", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  event: text("event").notNull(),
  detail: text("detail", { mode: "json" }),
}, (t) => [index("audit_ts_idx").on(t.ts)]);

export type Video = typeof videos.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Tag = typeof tags.$inferSelect;
export type Collection = typeof collections.$inferSelect;