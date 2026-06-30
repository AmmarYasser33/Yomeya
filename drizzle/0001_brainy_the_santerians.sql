DROP INDEX `day_closes_branch_id_business_date_unique`;--> statement-breakpoint
CREATE INDEX `day_closes_branch_date_idx` ON `day_closes` (`branch_id`,`business_date`);