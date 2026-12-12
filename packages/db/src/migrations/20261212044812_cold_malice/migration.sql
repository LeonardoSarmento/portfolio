CREATE TABLE `site_settings` (
	`id` text PRIMARY KEY,
	`profile` text DEFAULT '{}' NOT NULL,
	`companion` text,
	`avatar_key` text,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	CONSTRAINT "site_settings_singleton_chk" CHECK("id" = 'site')
);
