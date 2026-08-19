CREATE TABLE `notices` (
	`id` text PRIMARY KEY NOT NULL,
	`package_name` text NOT NULL,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`posted_at` text NOT NULL,
	`handled_at` text,
	`transaction_id` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `notices_posted_idx` ON `notices` (`posted_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `notices_unique` ON `notices` (`package_name`,`posted_at`,`body`);