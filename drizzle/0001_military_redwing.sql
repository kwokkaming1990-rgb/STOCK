CREATE TABLE `assets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`category` varchar(64) NOT NULL,
	`quantity` decimal(20,8) NOT NULL DEFAULT '0',
	`price` decimal(20,8) NOT NULL DEFAULT '0',
	`currency` enum('HKD','USD','TWD','CNY') NOT NULL DEFAULT 'HKD',
	`ticker` varchar(32),
	`autoFetch` boolean NOT NULL DEFAULT false,
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `assets_id` PRIMARY KEY(`id`)
);
