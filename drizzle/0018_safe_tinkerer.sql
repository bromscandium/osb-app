CREATE TABLE `items` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`amount` integer,
	`default_category_id` text,
	`archived` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`default_category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `items_name_unique` ON `items` (`name`);--> statement-breakpoint
CREATE TABLE `transaction_items` (
	`id` text PRIMARY KEY NOT NULL,
	`transaction_id` text NOT NULL,
	`item_id` text NOT NULL,
	`amount` integer,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`transaction_id`) REFERENCES `transactions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `transaction_items_transaction_idx` ON `transaction_items` (`transaction_id`);--> statement-breakpoint
CREATE INDEX `transaction_items_item_idx` ON `transaction_items` (`item_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `transaction_items_unique` ON `transaction_items` (`transaction_id`,`item_id`);--> statement-breakpoint
CREATE TABLE `migrated_pieces` (
	`payee_id` text NOT NULL,
	`name` text NOT NULL,
	`position` integer NOT NULL
);--> statement-breakpoint
INSERT INTO `migrated_pieces` (`payee_id`, `name`, `position`)
WITH RECURSIVE split(`payee_id`, `head`, `rest`, `position`) AS (
	SELECT
		`id`,
		trim(CASE WHEN instr(`name`, ',') > 0 THEN substr(`name`, 1, instr(`name`, ',') - 1) ELSE `name` END),
		CASE WHEN instr(`name`, ',') > 0 THEN substr(`name`, instr(`name`, ',') + 1) ELSE '' END,
		0
	FROM `payees`
	UNION ALL
	SELECT
		`payee_id`,
		trim(CASE WHEN instr(`rest`, ',') > 0 THEN substr(`rest`, 1, instr(`rest`, ',') - 1) ELSE `rest` END),
		CASE WHEN instr(`rest`, ',') > 0 THEN substr(`rest`, instr(`rest`, ',') + 1) ELSE '' END,
		`position` + 1
	FROM split
	WHERE length(`rest`) > 0
)
SELECT `payee_id`, `head`, `position` FROM split WHERE length(`head`) > 0;--> statement-breakpoint
CREATE INDEX `migrated_pieces_payee_idx` ON `migrated_pieces` (`payee_id`);--> statement-breakpoint
CREATE INDEX `migrated_pieces_name_idx` ON `migrated_pieces` (lower(`name`));--> statement-breakpoint
INSERT INTO `items` (`id`, `name`, `default_category_id`, `archived`)
SELECT
	lower(hex(randomblob(16))),
	`piece`.`display`,
	(
		SELECT `p`.`default_category_id`
		FROM `migrated_pieces` `mine`
		JOIN `payees` `p` ON `p`.`id` = `mine`.`payee_id`
		WHERE lower(`mine`.`name`) = `piece`.`folded`
			AND `p`.`default_category_id` IS NOT NULL
			AND (
				SELECT count(*) FROM `migrated_pieces` `lone`
				WHERE `lone`.`payee_id` = `p`.`id`
			) = 1
		LIMIT 1
	),
	`piece`.`archived`
FROM (
	SELECT
		lower(`mp`.`name`) AS `folded`,
		min(`mp`.`name`) AS `display`,
		min(`p`.`archived`) AS `archived`
	FROM `migrated_pieces` `mp`
	JOIN `payees` `p` ON `p`.`id` = `mp`.`payee_id`
	GROUP BY lower(`mp`.`name`)
) AS `piece`;--> statement-breakpoint
INSERT INTO `transaction_items` (`id`, `transaction_id`, `item_id`, `sort_order`)
SELECT
	lower(hex(randomblob(16))),
	`paired`.`transaction_id`,
	`paired`.`item_id`,
	row_number() OVER (
		PARTITION BY `paired`.`transaction_id`
		ORDER BY `paired`.`at`, `paired`.`item_id`
	) - 1
FROM (
	SELECT
		`t`.`id` AS `transaction_id`,
		`i`.`id` AS `item_id`,
		min(`piece`.`position`) AS `at`
	FROM `transactions` `t`
	JOIN `migrated_pieces` `piece` ON `piece`.`payee_id` = `t`.`payee_id`
	JOIN `items` `i` ON lower(`i`.`name`) = lower(`piece`.`name`)
	GROUP BY `t`.`id`, `i`.`id`
) AS `paired`;--> statement-breakpoint
DROP TABLE `migrated_pieces`;
