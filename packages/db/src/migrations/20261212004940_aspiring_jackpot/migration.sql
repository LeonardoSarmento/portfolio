CREATE TABLE `instagram_post` (
	`id` text PRIMARY KEY,
	`media_type` text NOT NULL,
	`image_url` text NOT NULL,
	`permalink` text NOT NULL,
	`caption` text DEFAULT '' NOT NULL,
	`posted_at` integer NOT NULL,
	CONSTRAINT "instagram_post_https_chk" CHECK("image_url" like 'https://%' and "permalink" like 'https://%')
);
--> statement-breakpoint
CREATE TABLE `instagram_token` (
	`id` text PRIMARY KEY,
	`token` text NOT NULL,
	`expires_at` integer NOT NULL,
	`synced_at` integer,
	`last_error` text
);
--> statement-breakpoint
CREATE INDEX `instagram_post_posted_at_idx` ON `instagram_post` (`posted_at`);