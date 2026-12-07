CREATE TABLE `post` (
	`id` text PRIMARY KEY,
	`slug` text NOT NULL,
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`labels` text DEFAULT '[]' NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`published_at` integer,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	CONSTRAINT "post_status_chk" CHECK("status" in ('draft', 'published')),
	CONSTRAINT "post_published_has_date_chk" CHECK("status" = 'draft' or "published_at" is not null),
	CONSTRAINT "post_slug_chk" CHECK(length("slug") between 1 and 80),
	CONSTRAINT "post_subject_chk" CHECK(length("subject") between 1 and 200),
	CONSTRAINT "post_body_chk" CHECK(length("body") <= 100000)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `post_slug_uidx` ON `post` (`slug`);--> statement-breakpoint
CREATE INDEX `post_status_published_at_idx` ON `post` (`status`,`published_at`,`id`);--> statement-breakpoint
CREATE INDEX `post_updated_at_idx` ON `post` (`updated_at`,`id`);