CREATE TABLE `node_layouts` (
	`node_id` varchar(255) NOT NULL,
	`components` text NOT NULL,
	`description` text,
	`updated_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `node_layouts_node_id` PRIMARY KEY(`node_id`)
);
--> statement-breakpoint
CREATE TABLE `node_pictures` (
	`id` int AUTO_INCREMENT NOT NULL,
	`node_id` varchar(255) NOT NULL,
	`picture_url` varchar(512) NOT NULL,
	`updated_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `node_pictures_id` PRIMARY KEY(`id`),
	CONSTRAINT `node_pictures_node_id_unique` UNIQUE(`node_id`)
);
--> statement-breakpoint
CREATE TABLE `user_nodes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`node_id` varchar(255) NOT NULL,
	CONSTRAINT `user_nodes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`username` varchar(255) NOT NULL,
	`email` varchar(255),
	`discord_id` varchar(255) NOT NULL,
	`profile_pic` varchar(512),
	`discord_roles` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_username_unique` UNIQUE(`username`),
	CONSTRAINT `users_discord_id_unique` UNIQUE(`discord_id`)
);
--> statement-breakpoint
ALTER TABLE `user_nodes` ADD CONSTRAINT `user_nodes_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;