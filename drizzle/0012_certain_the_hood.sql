PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`amount` integer NOT NULL,
	`currency` text NOT NULL,
	`fx_rate` real DEFAULT 1 NOT NULL,
	`account_amount` integer DEFAULT 0 NOT NULL,
	`counter_amount` integer,
	`occurred_at` text NOT NULL,
	`account_id` text NOT NULL,
	`counter_account_id` text,
	`transfer_group_id` text,
	`split_group_id` text,
	`category_id` text,
	`payee_id` text,
	`note` text,
	`status` text DEFAULT 'accepted' NOT NULL,
	`source` text DEFAULT 'manual' NOT NULL,
	`external_id` text,
	`connection_id` text,
	`recurrence_id` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`currency`) REFERENCES `currencies`(`code`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`counter_account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`payee_id`) REFERENCES `payees`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`connection_id`) REFERENCES `connections`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`recurrence_id`) REFERENCES `recurrences`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
INSERT INTO `__new_transactions`("id", "type", "amount", "currency", "fx_rate", "account_amount", "counter_amount", "occurred_at", "account_id", "counter_account_id", "transfer_group_id", "split_group_id", "category_id", "payee_id", "note", "status", "source", "external_id", "connection_id", "recurrence_id", "created_at") SELECT "id", "type", "amount", "currency", "fx_rate", "account_amount", "counter_amount", "occurred_at", "account_id", "counter_account_id", "transfer_group_id", "split_group_id", "category_id", "payee_id", "note", "status", "source", "external_id", "connection_id", "recurrence_id", "created_at" FROM `transactions`;--> statement-breakpoint
DROP TABLE `transactions`;--> statement-breakpoint
ALTER TABLE `__new_transactions` RENAME TO `transactions`;--> statement-breakpoint
UPDATE `transactions` SET `status` = 'accepted' WHERE `status` NOT IN ('accepted', 'draft', 'cancelled');--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `transactions_occurred_idx` ON `transactions` (`occurred_at`);--> statement-breakpoint
CREATE INDEX `transactions_status_idx` ON `transactions` (`status`);--> statement-breakpoint
CREATE INDEX `transactions_account_idx` ON `transactions` (`account_id`);--> statement-breakpoint
CREATE INDEX `transactions_account_occurred_idx` ON `transactions` (`account_id`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `transactions_category_idx` ON `transactions` (`category_id`);--> statement-breakpoint
CREATE INDEX `transactions_payee_idx` ON `transactions` (`payee_id`);--> statement-breakpoint
CREATE INDEX `transactions_counter_account_idx` ON `transactions` (`counter_account_id`);--> statement-breakpoint
CREATE INDEX `transactions_transfer_group_idx` ON `transactions` (`transfer_group_id`);--> statement-breakpoint
CREATE INDEX `transactions_split_group_idx` ON `transactions` (`split_group_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `transactions_external_unique` ON `transactions` (`connection_id`,`external_id`);--> statement-breakpoint
ALTER TABLE `connections` ADD `write_as` text DEFAULT 'draft' NOT NULL;