CREATE TABLE `boards` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer,
	`name` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `fund_allocations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`fund_id` integer NOT NULL,
	`item_id` integer NOT NULL,
	`amount_minor` integer NOT NULL,
	FOREIGN KEY (`fund_id`) REFERENCES `funds`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `funds` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer,
	`amount_minor` integer NOT NULL,
	`unallocated_minor` integer NOT NULL,
	`source` text DEFAULT 'manual' NOT NULL,
	`ai_assisted` integer DEFAULT false NOT NULL,
	`received_at` text NOT NULL,
	`legacy_id` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `funds_legacy_id_unique` ON `funds` (`legacy_id`);--> statement-breakpoint
CREATE TABLE `items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer,
	`board_id` integer,
	`board_order` integer DEFAULT 0 NOT NULL,
	`name` text NOT NULL,
	`price_minor` integer DEFAULT 0 NOT NULL,
	`funded_minor` integer DEFAULT 0 NOT NULL,
	`zone` text NOT NULL,
	`tier` text,
	`status` text DEFAULT 'active' NOT NULL,
	`priority` integer DEFAULT 2 NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`url` text DEFAULT '' NOT NULL,
	`image_url` text DEFAULT '' NOT NULL,
	`ai_suggested` integer DEFAULT false NOT NULL,
	`added_at` text NOT NULL,
	`completed_at` text,
	`legacy_id` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`board_id`) REFERENCES `boards`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `items_legacy_id_unique` ON `items` (`legacy_id`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`username` text NOT NULL,
	`display_name` text NOT NULL,
	`password_hash` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_username_unique` ON `users` (`username`);