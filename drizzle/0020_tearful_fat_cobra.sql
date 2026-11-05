CREATE INDEX `notices_unhandled_posted_idx` ON `notices` (`posted_at`) WHERE "notices"."handled_at" is null;--> statement-breakpoint
CREATE INDEX `items_lower_name_idx` ON `items` (lower("name"));--> statement-breakpoint
CREATE INDEX `transactions_carried_idx` ON `transactions` (`status`,`counted`,`occurred_at`,`type`,`amount`,`currency`,`fx_rate`,`account_id`,`counter_account_id`);