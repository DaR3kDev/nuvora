-- These tables already existed when Drizzle was adopted, hence IF NOT EXISTS.
CREATE TABLE IF NOT EXISTS `accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`initial_balance` integer DEFAULT 0 NOT NULL,
	CONSTRAINT "accounts_type" CHECK("accounts"."type" IN ('cash', 'bank', 'savings', 'card'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`icon` text NOT NULL,
	CONSTRAINT "categories_type" CHECK("categories"."type" IN ('income', 'expense'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`amount` integer NOT NULL,
	`account_id` text NOT NULL,
	`category_id` text NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`date` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "transactions_type" CHECK("transactions"."type" IN ('income', 'expense')),
	CONSTRAINT "transactions_amount" CHECK("transactions"."amount" > 0)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `transactions_date` ON `transactions` (`date`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `transactions_account` ON `transactions` (`account_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `transactions_category` ON `transactions` (`category_id`);