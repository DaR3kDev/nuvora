ALTER TABLE `categories` ADD `monthly_limit` integer;--> statement-breakpoint
ALTER TABLE `auth_users` ADD `username` text;--> statement-breakpoint
CREATE UNIQUE INDEX `auth_users_username_unique` ON `auth_users` (`username`);