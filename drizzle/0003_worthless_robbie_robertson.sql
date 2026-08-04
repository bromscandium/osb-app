ALTER TABLE `budgets` ADD `account_id` text REFERENCES accounts(id);--> statement-breakpoint
ALTER TABLE `tags` ADD `icon` text;