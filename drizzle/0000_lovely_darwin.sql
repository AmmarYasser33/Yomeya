CREATE TABLE `app_meta` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text
);
--> statement-breakpoint
CREATE TABLE `backup_queue` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`snapshot_path` text NOT NULL,
	`dest` text NOT NULL,
	`status` text NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `branches` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`is_default` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `cash_movements` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`branch_id` integer NOT NULL,
	`type` text NOT NULL,
	`amount` integer NOT NULL,
	`ref_kind` text,
	`ref_id` integer,
	`reverses_movement_id` integer,
	`expense_category` text,
	`note` text,
	`day_close_id` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "mv_signed" CHECK("cash_movements"."amount" <> 0 AND ("cash_movements"."amount" > 0 OR "cash_movements"."reverses_movement_id" IS NOT NULL OR "cash_movements"."type" = 'close_adjustment')),
	CONSTRAINT "mv_reversal_note" CHECK("cash_movements"."reverses_movement_id" IS NULL OR "cash_movements"."note" IS NOT NULL)
);
--> statement-breakpoint
CREATE INDEX `cash_movements_created_at_idx` ON `cash_movements` (`created_at`);--> statement-breakpoint
CREATE INDEX `cash_movements_day_close_id_idx` ON `cash_movements` (`day_close_id`);--> statement-breakpoint
CREATE TABLE `counters` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`branch_id` integer NOT NULL,
	`kind` text NOT NULL,
	`value` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `counters_branch_id_kind_unique` ON `counters` (`branch_id`,`kind`);--> statement-breakpoint
CREATE TABLE `customers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`phone` text,
	`credit_limit` integer,
	`balance` integer DEFAULT 0 NOT NULL,
	`notes` text
);
--> statement-breakpoint
CREATE TABLE `day_closes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`branch_id` integer NOT NULL,
	`business_date` text NOT NULL,
	`opening` integer NOT NULL,
	`expected` integer NOT NULL,
	`counted` integer NOT NULL,
	`diff` integer NOT NULL,
	`note` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `day_closes_branch_id_business_date_unique` ON `day_closes` (`branch_id`,`business_date`);--> statement-breakpoint
CREATE TABLE `invoice_lines` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`invoice_id` integer NOT NULL,
	`item_id` integer,
	`variant_id` integer,
	`description` text,
	`qty` integer NOT NULL,
	`unit_price` integer NOT NULL,
	`unit_cost` integer NOT NULL,
	`total` integer NOT NULL,
	`provisional_cost` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`invoice_id`) REFERENCES `invoices`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`variant_id`) REFERENCES `variants`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "il_one_target" CHECK(("invoice_lines"."item_id" IS NOT NULL) + ("invoice_lines"."variant_id" IS NOT NULL) + ("invoice_lines"."description" IS NOT NULL) = 1)
);
--> statement-breakpoint
CREATE INDEX `invoice_lines_invoice_id_idx` ON `invoice_lines` (`invoice_id`);--> statement-breakpoint
CREATE TABLE `invoices` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`branch_id` integer NOT NULL,
	`no` integer NOT NULL,
	`kind` text NOT NULL,
	`ref_invoice_id` integer,
	`customer_id` integer,
	`subtotal` integer NOT NULL,
	`discount_kind` text,
	`discount_value` integer,
	`total` integer NOT NULL,
	`paid_cash` integer DEFAULT 0 NOT NULL,
	`on_credit` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "inv_balanced" CHECK("invoices"."paid_cash" + "invoices"."on_credit" = "invoices"."total"),
	CONSTRAINT "inv_sign" CHECK(("invoices"."kind" = 'sale' AND "invoices"."subtotal" >= 0 AND "invoices"."total" >= 0 AND "invoices"."paid_cash" >= 0 AND "invoices"."on_credit" >= 0 AND ("invoices"."discount_value" IS NULL OR "invoices"."discount_value" >= 0)) OR ("invoices"."kind" = 'return' AND "invoices"."subtotal" <= 0 AND "invoices"."total" <= 0 AND "invoices"."paid_cash" <= 0 AND "invoices"."on_credit" <= 0 AND ("invoices"."discount_value" IS NULL OR "invoices"."discount_value" <= 0)))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `invoices_branch_id_kind_no_unique` ON `invoices` (`branch_id`,`kind`,`no`);--> statement-breakpoint
CREATE TABLE `items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`branch_id` integer NOT NULL,
	`name` text NOT NULL,
	`search_name` text NOT NULL,
	`type` text DEFAULT 'simple' NOT NULL,
	`unit` text NOT NULL,
	`bulk_unit` text,
	`bulk_factor` integer,
	`barcode` text,
	`price` integer DEFAULT 0 NOT NULL,
	`cost_avg` integer DEFAULT 0 NOT NULL,
	`qty` integer DEFAULT 0 NOT NULL,
	`reorder_level` integer DEFAULT 0 NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `items_search_name_idx` ON `items` (`search_name`);--> statement-breakpoint
CREATE UNIQUE INDEX `items_barcode_idx` ON `items` (`barcode`) WHERE "items"."barcode" IS NOT NULL;--> statement-breakpoint
CREATE TABLE `purchase_lines` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`purchase_id` integer NOT NULL,
	`item_id` integer,
	`variant_id` integer,
	`qty` integer NOT NULL,
	`unit_cost` integer NOT NULL,
	`total` integer NOT NULL,
	FOREIGN KEY (`purchase_id`) REFERENCES `purchases`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`variant_id`) REFERENCES `variants`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "pl_one_target" CHECK(("purchase_lines"."item_id" IS NOT NULL) + ("purchase_lines"."variant_id" IS NOT NULL) = 1)
);
--> statement-breakpoint
CREATE TABLE `purchases` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`branch_id` integer NOT NULL,
	`no` integer NOT NULL,
	`supplier_id` integer,
	`total` integer NOT NULL,
	`paid_cash` integer DEFAULT 0 NOT NULL,
	`on_credit` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`supplier_id`) REFERENCES `suppliers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `purchases_branch_id_no_unique` ON `purchases` (`branch_id`,`no`);--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text
);
--> statement-breakpoint
CREATE TABLE `stock_adjustments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`branch_id` integer NOT NULL,
	`item_id` integer,
	`variant_id` integer,
	`qty_delta` integer NOT NULL,
	`unit_cost_snapshot` integer NOT NULL,
	`value_delta` integer NOT NULL,
	`reason` text NOT NULL,
	`note` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`variant_id`) REFERENCES `variants`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "sa_one_target" CHECK(("stock_adjustments"."item_id" IS NOT NULL) + ("stock_adjustments"."variant_id" IS NOT NULL) = 1)
);
--> statement-breakpoint
CREATE TABLE `suppliers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`phone` text,
	`balance` integer DEFAULT 0 NOT NULL,
	`notes` text
);
--> statement-breakpoint
CREATE TABLE `variants` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`item_id` integer NOT NULL,
	`size` text,
	`color` text,
	`barcode` text,
	`price_override` integer,
	`cost_avg` integer DEFAULT 0 NOT NULL,
	`qty` integer DEFAULT 0 NOT NULL,
	`reorder_level` integer,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `variants_item_id_idx` ON `variants` (`item_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `variants_barcode_idx` ON `variants` (`barcode`) WHERE "variants"."barcode" IS NOT NULL;