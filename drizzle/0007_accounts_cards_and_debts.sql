CREATE TABLE `debt_payments` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`debt_id` text NOT NULL,
	`amount` integer NOT NULL,
	`account_id` text,
	`date` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `auth_users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`debt_id`) REFERENCES `debts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "debt_payments_amount" CHECK("debt_payments"."amount" > 0)
);
--> statement-breakpoint
CREATE INDEX `debt_payments_user` ON `debt_payments` (`user_id`);--> statement-breakpoint
CREATE INDEX `debt_payments_debt` ON `debt_payments` (`debt_id`);--> statement-breakpoint
CREATE INDEX `debt_payments_account` ON `debt_payments` (`account_id`);--> statement-breakpoint
CREATE TABLE `debts` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`kind` text NOT NULL,
	`person` text NOT NULL,
	`amount` integer NOT NULL,
	`account_id` text,
	`note` text DEFAULT '' NOT NULL,
	`date` text NOT NULL,
	`due_date` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `auth_users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "debts_kind" CHECK("debts"."kind" IN ('owe', 'lent')),
	CONSTRAINT "debts_amount" CHECK("debts"."amount" > 0)
);
--> statement-breakpoint
CREATE INDEX `debts_user` ON `debts` (`user_id`);--> statement-breakpoint
CREATE INDEX `debts_account` ON `debts` (`account_id`);--> statement-breakpoint
ALTER TABLE `accounts` ADD `archived` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `accounts` ADD `credit_limit` integer;--> statement-breakpoint
ALTER TABLE `accounts` ADD `cutoff_day` integer;--> statement-breakpoint
ALTER TABLE `accounts` ADD `payment_day` integer;--> statement-breakpoint
ALTER TABLE `transactions` ADD `installments` integer DEFAULT 1 NOT NULL;