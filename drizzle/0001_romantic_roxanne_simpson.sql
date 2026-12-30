CREATE TABLE `budgets` (
	`id` text PRIMARY KEY NOT NULL,
	`category_id` text NOT NULL,
	`year_month` text NOT NULL,
	`amount_cents` integer NOT NULL,
	`currency` text NOT NULL,
	`warning_threshold_percent` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `idx_budgets_category_id` ON `budgets` (`category_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_budgets_category_month_currency` ON `budgets` (`category_id`,`year_month`,`currency`);--> statement-breakpoint
CREATE INDEX `idx_budgets_year_month` ON `budgets` (`year_month`);--> statement-breakpoint
CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`normalized_name` text NOT NULL,
	`kind` text NOT NULL,
	`color` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_categories_normalized_name` ON `categories` (`normalized_name`);