PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_budgets` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text,
	`category_id` text,
	`account_id` text,
	`amount` integer NOT NULL,
	`currency` text NOT NULL,
	`period` text DEFAULT 'monthly' NOT NULL,
	`starts_on` text NOT NULL,
	`ends_on` text,
	`rollover` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`currency`) REFERENCES `currencies`(`code`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_budgets`("id", "name", "category_id", "account_id", "amount", "currency", "period", "starts_on", "ends_on", "rollover", "created_at") SELECT "id", "name", "category_id", "account_id", "amount", "currency", "period", "starts_on", "ends_on", "rollover", "created_at" FROM `budgets`;--> statement-breakpoint
DROP TABLE `budgets`;--> statement-breakpoint
ALTER TABLE `__new_budgets` RENAME TO `budgets`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `budgets_category_idx` ON `budgets` (`category_id`);