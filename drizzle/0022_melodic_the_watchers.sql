DROP INDEX `transactions_counter_account_idx`;--> statement-breakpoint
CREATE INDEX `transactions_counter_account_occurred_idx` ON `transactions` (`counter_account_id`,`occurred_at`);