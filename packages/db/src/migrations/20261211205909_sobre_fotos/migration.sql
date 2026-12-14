CREATE TABLE `about_media` (
	`id` text PRIMARY KEY,
	`key` text NOT NULL,
	`name` text NOT NULL,
	`content_type` text NOT NULL,
	`size` integer NOT NULL,
	`alt` text DEFAULT '' NOT NULL,
	`position` integer NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	CONSTRAINT "about_media_name_chk" CHECK(length("name") between 1 and 120),
	CONSTRAINT "about_media_alt_chk" CHECK(length("alt") <= 160),
	CONSTRAINT "about_media_size_chk" CHECK("size" between 1 and 5242880)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `about_media_key_uidx` ON `about_media` (`key`);--> statement-breakpoint
CREATE INDEX `about_media_position_idx` ON `about_media` (`position`);