CREATE TABLE `analytics_event` (
	`id` text PRIMARY KEY,
	`type` text NOT NULL,
	`target_kind` text NOT NULL,
	`target` text NOT NULL,
	`visitor` text NOT NULL,
	`session` text NOT NULL,
	`value` integer,
	`detail` text,
	`device` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	CONSTRAINT "analytics_event_type_chk" CHECK("type" in ('view', 'read', 'time', 'click', 'conversion', 'vital', 'nav', 'action')),
	CONSTRAINT "analytics_event_kind_chk" CHECK("target_kind" in ('post', 'project', 'page')),
	CONSTRAINT "analytics_event_device_chk" CHECK("device" in ('mobile', 'desktop'))
);
--> statement-breakpoint
CREATE INDEX `analytics_event_target_idx` ON `analytics_event` (`type`,`target_kind`,`target`,`created_at`);--> statement-breakpoint
CREATE INDEX `analytics_event_created_at_idx` ON `analytics_event` (`created_at`);--> statement-breakpoint
CREATE INDEX `analytics_event_visitor_created_at_idx` ON `analytics_event` (`visitor`,`created_at`);