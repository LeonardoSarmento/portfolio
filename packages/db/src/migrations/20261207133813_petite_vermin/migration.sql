CREATE TABLE `message` (
	`id` text PRIMARY KEY,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`subject` text NOT NULL,
	`body` text NOT NULL,
	`client_hash` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	CONSTRAINT "message_body_length_chk" CHECK(length("body") between 10 and 4000)
);
--> statement-breakpoint
CREATE INDEX `message_client_hash_created_at_idx` ON `message` (`client_hash`,`created_at`);