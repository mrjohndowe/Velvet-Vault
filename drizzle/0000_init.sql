CREATE TABLE `audit_log` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ts` integer NOT NULL,
	`event` text NOT NULL,
	`detail` text
);
--> statement-breakpoint
CREATE INDEX `audit_ts_idx` ON `audit_log` (`ts`);--> statement-breakpoint
CREATE TABLE `categories` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`parent_id` integer
);
--> statement-breakpoint
CREATE TABLE `collection_videos` (
	`collection_id` integer NOT NULL,
	`video_id` integer NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`collection_id`, `video_id`),
	FOREIGN KEY (`collection_id`) REFERENCES `collections`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`video_id`) REFERENCES `videos`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `collections` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`kind` text DEFAULT 'collection' NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `tags` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tags_name_uq` ON `tags` (`name`);--> statement-breakpoint
CREATE TABLE `video_tags` (
	`video_id` integer NOT NULL,
	`tag_id` integer NOT NULL,
	PRIMARY KEY(`video_id`, `tag_id`),
	FOREIGN KEY (`video_id`) REFERENCES `videos`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tag_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `videos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`alt_title` text,
	`file_name` text NOT NULL,
	`file_path` text NOT NULL,
	`file_ext` text NOT NULL,
	`format` text,
	`size_bytes` integer DEFAULT 0 NOT NULL,
	`duration_sec` real,
	`width` integer,
	`height` integer,
	`fps` real,
	`codec` text,
	`date_added` integer NOT NULL,
	`recorded_at` integer,
	`file_modified_at` integer,
	`last_meta_check` integer,
	`category_id` integer,
	`studio` text,
	`performers` text,
	`source` text,
	`rating` integer DEFAULT 0 NOT NULL,
	`review` text,
	`description` text,
	`private_notes` text,
	`favorite` integer DEFAULT false NOT NULL,
	`bookmarked` integer DEFAULT false NOT NULL,
	`watch_status` text DEFAULT 'unwatched' NOT NULL,
	`last_watched_at` integer,
	`watch_count` integer DEFAULT 0 NOT NULL,
	`progress_sec` real DEFAULT 0 NOT NULL,
	`missing` integer DEFAULT false NOT NULL,
	`hash` text,
	`privacy` text DEFAULT 'standard' NOT NULL,
	`content_warnings` text,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `videos_path_uq` ON `videos` (`file_path`);--> statement-breakpoint
CREATE INDEX `videos_title_idx` ON `videos` (`title`);--> statement-breakpoint
CREATE INDEX `videos_file_name_idx` ON `videos` (`file_name`);--> statement-breakpoint
CREATE INDEX `videos_category_idx` ON `videos` (`category_id`);--> statement-breakpoint
CREATE INDEX `videos_status_idx` ON `videos` (`watch_status`);--> statement-breakpoint
CREATE INDEX `videos_size_idx` ON `videos` (`size_bytes`);--> statement-breakpoint
CREATE INDEX `videos_duration_idx` ON `videos` (`duration_sec`);--> statement-breakpoint
CREATE INDEX `videos_added_idx` ON `videos` (`date_added`);--> statement-breakpoint
CREATE INDEX `videos_rating_idx` ON `videos` (`rating`);--> statement-breakpoint
CREATE INDEX `videos_hash_idx` ON `videos` (`hash`);--> statement-breakpoint
CREATE INDEX `videos_missing_idx` ON `videos` (`missing`);