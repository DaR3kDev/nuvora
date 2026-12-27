CREATE TABLE `recurring_transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`amount` integer NOT NULL,
	`account_id` text NOT NULL,
	`category_id` text NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`frequency` text NOT NULL,
	`start_date` text NOT NULL,
	`next_date` text NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `auth_users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "recurring_type" CHECK("recurring_transactions"."type" IN ('income', 'expense')),
	CONSTRAINT "recurring_amount" CHECK("recurring_transactions"."amount" > 0),
	CONSTRAINT "recurring_frequency" CHECK("recurring_transactions"."frequency" IN ('weekly', 'fortnight', 'monthly', 'yearly'))
);
--> statement-breakpoint
CREATE INDEX `recurring_user` ON `recurring_transactions` (`user_id`);--> statement-breakpoint
CREATE INDEX `recurring_account` ON `recurring_transactions` (`account_id`);--> statement-breakpoint
CREATE INDEX `recurring_category` ON `recurring_transactions` (`category_id`);--> statement-breakpoint
CREATE TABLE `transfers` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`amount` integer NOT NULL,
	`from_account_id` text NOT NULL,
	`to_account_id` text NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`date` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `auth_users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`from_account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`to_account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "transfers_amount" CHECK("transfers"."amount" > 0),
	CONSTRAINT "transfers_accounts" CHECK("transfers"."from_account_id" <> "transfers"."to_account_id")
);
--> statement-breakpoint
CREATE INDEX `transfers_user_date` ON `transfers` (`user_id`,`date`);--> statement-breakpoint
CREATE INDEX `transfers_from` ON `transfers` (`from_account_id`);--> statement-breakpoint
CREATE INDEX `transfers_to` ON `transfers` (`to_account_id`);