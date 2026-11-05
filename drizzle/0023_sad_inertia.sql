ALTER TABLE `recurrences` ADD `remind_on` integer DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `recurrences` ADD `remind_days` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE `recurrences` ADD `remind_hour` integer DEFAULT 12 NOT NULL;--> statement-breakpoint
ALTER TABLE `recurrences` ADD `remind_minute` integer DEFAULT 0 NOT NULL;