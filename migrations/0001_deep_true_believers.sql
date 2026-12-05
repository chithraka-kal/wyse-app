CREATE TABLE `agent_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`type` text NOT NULL,
	`item_id` integer,
	`prompt` text DEFAULT '' NOT NULL,
	`response` text DEFAULT '' NOT NULL,
	`success` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
ALTER TABLE `boards` ADD `legacy_id` text;--> statement-breakpoint
CREATE UNIQUE INDEX `boards_legacy_id_unique` ON `boards` (`legacy_id`);--> statement-breakpoint
ALTER TABLE `users` ADD `password_salt` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `legacy_id` text;--> statement-breakpoint
CREATE UNIQUE INDEX `users_legacy_id_unique` ON `users` (`legacy_id`);