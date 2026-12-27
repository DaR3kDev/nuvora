CREATE TABLE `salary_plans` (
	`user_id` text PRIMARY KEY NOT NULL,
	`salary` integer,
	`needs` integer NOT NULL,
	`wants` integer NOT NULL,
	`savings` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `auth_users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "salary_plans_salary" CHECK("salary_plans"."salary" IS NULL OR "salary_plans"."salary" > 0),
	CONSTRAINT "salary_plans_percent" CHECK("salary_plans"."needs" >= 0 AND "salary_plans"."wants" >= 0 AND "salary_plans"."savings" >= 0
        AND "salary_plans"."needs" + "salary_plans"."wants" + "salary_plans"."savings" = 100)
);
--> statement-breakpoint
ALTER TABLE `categories` ADD `salary_part` text;--> statement-breakpoint
-- Classifies the categories Nuvora creates by itself. The user can change them.
UPDATE `categories` SET `salary_part` = 'needs' WHERE `type` = 'expense' AND `name` IN ('Mercado', 'Transporte', 'Vivienda', 'Servicios', 'Salud');--> statement-breakpoint
UPDATE `categories` SET `salary_part` = 'wants' WHERE `type` = 'expense' AND `name` IN ('Restaurantes', 'Otros gastos');
