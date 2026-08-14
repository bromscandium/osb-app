ALTER TABLE `accounts` ADD `connection_id` text REFERENCES connections(id) ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE `accounts` ADD `external_id` text;--> statement-breakpoint
CREATE UNIQUE INDEX `accounts_external_unique` ON `accounts` (`connection_id`,`external_id`);--> statement-breakpoint
ALTER TABLE `connections` ADD `institution_id` text DEFAULT '' NOT NULL;