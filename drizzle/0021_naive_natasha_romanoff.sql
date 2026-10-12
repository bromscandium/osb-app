ALTER TABLE `transactions` ADD `fee` integer;--> statement-breakpoint
ALTER TABLE `transactions` ADD `fee_currency` text REFERENCES currencies(code);--> statement-breakpoint
ALTER TABLE `transactions` ADD `fee_account_amount` integer;--> statement-breakpoint
ALTER TABLE `transactions` ADD `fee_fx_rate` real;