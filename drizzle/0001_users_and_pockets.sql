CREATE TABLE `auth_credentials` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`password` text,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `auth_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `auth_credentials_user` ON `auth_credentials` (`user_id`);--> statement-breakpoint
CREATE TABLE `pocket_movements` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`origin` text NOT NULL,
	`amount` integer NOT NULL,
	`from_pocket_id` text,
	`to_pocket_id` text,
	`source_transaction_id` text,
	`note` text DEFAULT '' NOT NULL,
	`date` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `auth_users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`from_pocket_id`) REFERENCES `pockets`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`to_pocket_id`) REFERENCES `pockets`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "pocket_movements_amount" CHECK("pocket_movements"."amount" > 0),
	CONSTRAINT "pocket_movements_origin" CHECK("pocket_movements"."origin" IN ('manual', 'schedule', 'income', 'reversal')),
	CONSTRAINT "pocket_movements_pockets" CHECK(("pocket_movements"."type" = 'deposit' AND "pocket_movements"."from_pocket_id" IS NULL AND "pocket_movements"."to_pocket_id" IS NOT NULL)
        OR ("pocket_movements"."type" = 'withdrawal' AND "pocket_movements"."from_pocket_id" IS NOT NULL AND "pocket_movements"."to_pocket_id" IS NULL)
        OR ("pocket_movements"."type" = 'transfer' AND "pocket_movements"."from_pocket_id" IS NOT NULL AND "pocket_movements"."to_pocket_id" IS NOT NULL
          AND "pocket_movements"."from_pocket_id" <> "pocket_movements"."to_pocket_id"))
);
--> statement-breakpoint
CREATE INDEX `pocket_movements_user` ON `pocket_movements` (`user_id`);--> statement-breakpoint
CREATE INDEX `pocket_movements_from` ON `pocket_movements` (`from_pocket_id`);--> statement-breakpoint
CREATE INDEX `pocket_movements_to` ON `pocket_movements` (`to_pocket_id`);--> statement-breakpoint
CREATE INDEX `pocket_movements_source` ON `pocket_movements` (`source_transaction_id`);--> statement-breakpoint
CREATE TABLE `pockets` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`account_id` text NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`goal_amount` integer,
	`deadline` text,
	`status` text DEFAULT 'active' NOT NULL,
	`auto_amount` integer,
	`auto_day` integer,
	`auto_since` text,
	`income_percent` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `auth_users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "pockets_status" CHECK("pockets"."status" IN ('active', 'paused', 'completed', 'archived')),
	CONSTRAINT "pockets_goal" CHECK("pockets"."goal_amount" IS NULL OR "pockets"."goal_amount" > 0),
	CONSTRAINT "pockets_auto" CHECK(("pockets"."auto_amount" IS NULL AND "pockets"."auto_day" IS NULL AND "pockets"."auto_since" IS NULL)
        OR ("pockets"."auto_amount" > 0 AND "pockets"."auto_day" IS NOT NULL AND "pockets"."auto_day" BETWEEN 1 AND 28 AND "pockets"."auto_since" IS NOT NULL)),
	CONSTRAINT "pockets_percent" CHECK("pockets"."income_percent" BETWEEN 0 AND 100)
);
--> statement-breakpoint
CREATE INDEX `pockets_user` ON `pockets` (`user_id`);--> statement-breakpoint
CREATE INDEX `pockets_account` ON `pockets` (`account_id`);--> statement-breakpoint
CREATE TABLE `auth_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`token` text NOT NULL,
	`user_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `auth_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `auth_sessions_token_unique` ON `auth_sessions` (`token`);--> statement-breakpoint
CREATE INDEX `auth_sessions_user` ON `auth_sessions` (`user_id`);--> statement-breakpoint
CREATE TABLE `auth_users` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`email_verified` integer DEFAULT false NOT NULL,
	`image` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `auth_users_email_unique` ON `auth_users` (`email`);--> statement-breakpoint
CREATE TABLE `auth_verifications` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `auth_verifications_identifier` ON `auth_verifications` (`identifier`);--> statement-breakpoint
ALTER TABLE `accounts` ADD `user_id` text REFERENCES auth_users(id);--> statement-breakpoint
CREATE INDEX `accounts_user` ON `accounts` (`user_id`);--> statement-breakpoint
ALTER TABLE `categories` ADD `user_id` text REFERENCES auth_users(id);--> statement-breakpoint
CREATE INDEX `categories_user` ON `categories` (`user_id`);--> statement-breakpoint
ALTER TABLE `transactions` ADD `user_id` text REFERENCES auth_users(id);--> statement-breakpoint
CREATE INDEX `transactions_user_date` ON `transactions` (`user_id`,`date`);