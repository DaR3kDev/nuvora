CREATE TABLE `salary_parts` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`percent` integer NOT NULL,
	`kind` text NOT NULL,
	`pocket_id` text,
	`position` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `auth_users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`pocket_id`) REFERENCES `pockets`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "salary_parts_percent" CHECK("salary_parts"."percent" BETWEEN 1 AND 100),
	CONSTRAINT "salary_parts_kind" CHECK("salary_parts"."kind" IN ('spend', 'save'))
);
--> statement-breakpoint
CREATE INDEX `salary_parts_user` ON `salary_parts` (`user_id`);--> statement-breakpoint
-- Plans made with the three fixed parts keep them as parts the user can edit.
INSERT INTO `salary_parts` (`id`, `user_id`, `name`, `percent`, `kind`, `position`) SELECT lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-8' || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))), `user_id`, 'Necesidades', `needs`, 'spend', 0 FROM `salary_plans` WHERE `needs` > 0;--> statement-breakpoint
INSERT INTO `salary_parts` (`id`, `user_id`, `name`, `percent`, `kind`, `position`) SELECT lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-8' || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))), `user_id`, 'Deseos', `wants`, 'spend', 1 FROM `salary_plans` WHERE `wants` > 0;--> statement-breakpoint
INSERT INTO `salary_parts` (`id`, `user_id`, `name`, `percent`, `kind`, `position`) SELECT lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-8' || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))), `user_id`, 'Ahorro y deudas', `savings`, 'save', 2 FROM `salary_plans` WHERE `savings` > 0;--> statement-breakpoint
-- Categories point to those parts. Without a plan they point to none.
UPDATE `categories` SET `salary_part` = (SELECT `p`.`id` FROM `salary_parts` `p` WHERE `p`.`user_id` = `categories`.`user_id` AND `p`.`position` = CASE `categories`.`salary_part` WHEN 'needs' THEN 0 WHEN 'wants' THEN 1 WHEN 'savings' THEN 2 END);--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_salary_plans` (
	`user_id` text PRIMARY KEY NOT NULL,
	`salary` integer,
	FOREIGN KEY (`user_id`) REFERENCES `auth_users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "salary_plans_salary" CHECK("__new_salary_plans"."salary" IS NULL OR "__new_salary_plans"."salary" > 0)
);
--> statement-breakpoint
INSERT INTO `__new_salary_plans`("user_id", "salary") SELECT "user_id", "salary" FROM `salary_plans`;--> statement-breakpoint
DROP TABLE `salary_plans`;--> statement-breakpoint
ALTER TABLE `__new_salary_plans` RENAME TO `salary_plans`;--> statement-breakpoint
PRAGMA foreign_keys=ON;