PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_account_types` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`group` text NOT NULL,
	`icon` text,
	`spendable` integer DEFAULT true NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_account_types`("id", "name", "group", "icon", "sort_order") SELECT "id", "name", "group", "icon", "sort_order" FROM `account_types`;--> statement-breakpoint
DROP TABLE `account_types`;--> statement-breakpoint
ALTER TABLE `__new_account_types` RENAME TO `account_types`;--> statement-breakpoint
UPDATE `account_types` SET `spendable` = false WHERE `group` <> 'asset';--> statement-breakpoint
PRAGMA foreign_keys=ON;
