CREATE TABLE `attachment` (
	`id` text PRIMARY KEY,
	`post_id` text NOT NULL,
	`key` text NOT NULL,
	`name` text NOT NULL,
	`content_type` text NOT NULL,
	`size` integer NOT NULL,
	`kind` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	CONSTRAINT `fk_attachment_post_id_post_id_fk` FOREIGN KEY (`post_id`) REFERENCES `post`(`id`) ON DELETE CASCADE,
	CONSTRAINT "attachment_kind_chk" CHECK("kind" in ('file', 'image', 'cover')),
	CONSTRAINT "attachment_name_chk" CHECK(length("name") between 1 and 120),
	CONSTRAINT "attachment_size_chk" CHECK("size" between 1 and 10485760 and ("kind" = 'file' or "size" <= 5242880))
);
--> statement-breakpoint
CREATE TABLE `post_version` (
	`id` text PRIMARY KEY,
	`post_id` text NOT NULL,
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`labels_json` text NOT NULL,
	`slug` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	CONSTRAINT `fk_post_version_post_id_post_id_fk` FOREIGN KEY (`post_id`) REFERENCES `post`(`id`) ON DELETE CASCADE,
	CONSTRAINT "post_version_subject_chk" CHECK(length("subject") between 1 and 200),
	CONSTRAINT "post_version_body_chk" CHECK(length("body") <= 100000)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `attachment_key_uidx` ON `attachment` (`key`);--> statement-breakpoint
CREATE INDEX `attachment_post_id_idx` ON `attachment` (`post_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `attachment_post_cover_uidx` ON `attachment` (`post_id`) WHERE "attachment"."kind" = 'cover';--> statement-breakpoint
CREATE INDEX `post_version_post_id_created_at_idx` ON `post_version` (`post_id`,`created_at`);