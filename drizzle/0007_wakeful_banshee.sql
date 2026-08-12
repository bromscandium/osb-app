ALTER TABLE `transactions` ADD `account_amount` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `transactions` ADD `counter_amount` integer;--> statement-breakpoint
UPDATE `transactions` SET `account_amount` = `amount`
WHERE `currency` = (
  SELECT `currency` FROM `accounts` WHERE `accounts`.`id` = `transactions`.`account_id`
);--> statement-breakpoint
UPDATE `transactions` SET `counter_amount` = -`amount`
WHERE `counter_account_id` IS NOT NULL AND `currency` = (
  SELECT `currency` FROM `accounts` WHERE `accounts`.`id` = `transactions`.`counter_account_id`
);
