import { sqliteTable, integer, text, unique, check, index, uniqueIndex } from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'

export const branches = sqliteTable('branches', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  isDefault: integer('is_default').notNull().default(0),
})

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value'),
})

export const appMeta = sqliteTable('app_meta', {
  key: text('key').primaryKey(),
  value: text('value'),
})

export const counters = sqliteTable('counters', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  branchId: integer('branch_id').notNull().references(() => branches.id),
  kind: text('kind', { enum: ['sale', 'return', 'purchase'] }).notNull(),
  value: integer('value').notNull().default(0),
}, (t) => ({
  uniqKind: unique().on(t.branchId, t.kind),
}))

export const customers = sqliteTable('customers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  phone: text('phone'),
  creditLimit: integer('credit_limit'),
  balance: integer('balance').notNull().default(0),
  notes: text('notes'),
})

export const suppliers = sqliteTable('suppliers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  phone: text('phone'),
  balance: integer('balance').notNull().default(0),
  notes: text('notes'),
})

export const items = sqliteTable('items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  branchId: integer('branch_id').notNull().references(() => branches.id),
  name: text('name').notNull(),
  searchName: text('search_name').notNull(),
  type: text('type', { enum: ['simple', 'model'] }).notNull().default('simple'),
  unit: text('unit').notNull(),
  bulkUnit: text('bulk_unit'),
  bulkFactor: integer('bulk_factor'),
  barcode: text('barcode'),
  price: integer('price').notNull().default(0),
  costAvg: integer('cost_avg').notNull().default(0),
  qty: integer('qty').notNull().default(0),
  reorderLevel: integer('reorder_level').notNull().default(0),
  isActive: integer('is_active').notNull().default(1),
}, (t) => ({
  searchNameIdx: index('items_search_name_idx').on(t.searchName),
  barcodeIdx: uniqueIndex('items_barcode_idx').on(t.barcode).where(sql`${t.barcode} IS NOT NULL`),
}))

export const variants = sqliteTable('variants', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  itemId: integer('item_id').notNull().references(() => items.id),
  size: text('size'),
  color: text('color'),
  barcode: text('barcode'),
  priceOverride: integer('price_override'),
  costAvg: integer('cost_avg').notNull().default(0),
  qty: integer('qty').notNull().default(0),
  reorderLevel: integer('reorder_level'),
}, (t) => ({
  itemIdIdx: index('variants_item_id_idx').on(t.itemId),
  barcodeIdx: uniqueIndex('variants_barcode_idx').on(t.barcode).where(sql`${t.barcode} IS NOT NULL`),
}))

export const invoices = sqliteTable('invoices', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  branchId: integer('branch_id').notNull().references(() => branches.id),
  no: integer('no').notNull(),
  kind: text('kind', { enum: ['sale', 'return'] }).notNull(),
  refInvoiceId: integer('ref_invoice_id'),
  customerId: integer('customer_id').references(() => customers.id),
  subtotal: integer('subtotal').notNull(),
  discountKind: text('discount_kind', { enum: ['amount', 'percent'] }),
  discountValue: integer('discount_value'),
  total: integer('total').notNull(),
  paidCash: integer('paid_cash').notNull().default(0),
  onCredit: integer('on_credit').notNull().default(0),
  createdAt: integer('created_at').notNull(),
}, (t) => ({
  uniqNo: unique().on(t.branchId, t.kind, t.no),
  balanced: check('inv_balanced', sql`${t.paidCash} + ${t.onCredit} = ${t.total}`),
  sign: check('inv_sign', sql`(${t.kind} = 'sale' AND ${t.subtotal} >= 0 AND ${t.total} >= 0 AND ${t.paidCash} >= 0 AND ${t.onCredit} >= 0 AND (${t.discountValue} IS NULL OR ${t.discountValue} >= 0)) OR (${t.kind} = 'return' AND ${t.subtotal} <= 0 AND ${t.total} <= 0 AND ${t.paidCash} <= 0 AND ${t.onCredit} <= 0 AND (${t.discountValue} IS NULL OR ${t.discountValue} <= 0))`),
}))

export const invoiceLines = sqliteTable('invoice_lines', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  invoiceId: integer('invoice_id').notNull().references(() => invoices.id),
  itemId: integer('item_id').references(() => items.id),
  variantId: integer('variant_id').references(() => variants.id),
  description: text('description'),
  qty: integer('qty').notNull(),
  unitPrice: integer('unit_price').notNull(),
  unitCost: integer('unit_cost').notNull(),
  total: integer('total').notNull(),
  provisionalCost: integer('provisional_cost').notNull().default(0),
}, (t) => ({
  invoiceIdIdx: index('invoice_lines_invoice_id_idx').on(t.invoiceId),
  oneTarget: check('il_one_target', sql`(${t.itemId} IS NOT NULL) + (${t.variantId} IS NOT NULL) + (${t.description} IS NOT NULL) = 1`),
}))

export const purchases = sqliteTable('purchases', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  branchId: integer('branch_id').notNull().references(() => branches.id),
  no: integer('no').notNull(),
  supplierId: integer('supplier_id').references(() => suppliers.id),
  total: integer('total').notNull(),
  paidCash: integer('paid_cash').notNull().default(0),
  onCredit: integer('on_credit').notNull().default(0),
  createdAt: integer('created_at').notNull(),
}, (t) => ({
  uniqNo: unique().on(t.branchId, t.no),
}))

export const purchaseLines = sqliteTable('purchase_lines', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  purchaseId: integer('purchase_id').notNull().references(() => purchases.id),
  itemId: integer('item_id').references(() => items.id),
  variantId: integer('variant_id').references(() => variants.id),
  qty: integer('qty').notNull(),
  unitCost: integer('unit_cost').notNull(),
  total: integer('total').notNull(),
}, (t) => ({
  oneTarget: check('pl_one_target', sql`(${t.itemId} IS NOT NULL) + (${t.variantId} IS NOT NULL) = 1`),
}))

export const cashMovements = sqliteTable('cash_movements', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  branchId: integer('branch_id').notNull().references(() => branches.id),
  type: text('type', { enum: ['sale_cash','customer_payment','opening_deposit','purchase_cash','supplier_payment','expense','owner_draw','return_refund','close_adjustment'] }).notNull(),
  amount: integer('amount').notNull(),
  refKind: text('ref_kind'),
  refId: integer('ref_id'),
  reversesMovementId: integer('reverses_movement_id'),
  expenseCategory: text('expense_category', { enum: ['rent','electricity','wages','transport','other'] }),
  note: text('note'),
  dayCloseId: integer('day_close_id'),
  createdAt: integer('created_at').notNull(),
}, (t) => ({
  signed: check('mv_signed', sql`${t.amount} <> 0 AND (${t.amount} > 0 OR ${t.reversesMovementId} IS NOT NULL OR ${t.type} = 'close_adjustment')`),
  reversalNote: check('mv_reversal_note', sql`${t.reversesMovementId} IS NULL OR ${t.note} IS NOT NULL`),
  createdAtIdx: index('cash_movements_created_at_idx').on(t.createdAt),
  dayCloseIdIdx: index('cash_movements_day_close_id_idx').on(t.dayCloseId),
}))

export const dayCloses = sqliteTable('day_closes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  branchId: integer('branch_id').notNull().references(() => branches.id),
  businessDate: text('business_date').notNull(),
  opening: integer('opening').notNull(),
  expected: integer('expected').notNull(),
  counted: integer('counted').notNull(),
  diff: integer('diff').notNull(),
  note: text('note'),
  createdAt: integer('created_at').notNull(),
}, (t) => ({
  branchDateIdx: index('day_closes_branch_date_idx').on(t.branchId, t.businessDate),
}))

export const stockAdjustments = sqliteTable('stock_adjustments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  branchId: integer('branch_id').notNull().references(() => branches.id),
  itemId: integer('item_id').references(() => items.id),
  variantId: integer('variant_id').references(() => variants.id),
  qtyDelta: integer('qty_delta').notNull(),
  unitCostSnapshot: integer('unit_cost_snapshot').notNull(),
  valueDelta: integer('value_delta').notNull(),
  reason: text('reason', { enum: ['damage', 'count', 'other'] }).notNull(),
  note: text('note'),
  createdAt: integer('created_at').notNull(),
}, (t) => ({
  oneTarget: check('sa_one_target', sql`(${t.itemId} IS NOT NULL) + (${t.variantId} IS NOT NULL) = 1`),
}))

export const backupQueue = sqliteTable('backup_queue', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  snapshotPath: text('snapshot_path').notNull(),
  dest: text('dest').notNull(),
  status: text('status').notNull(),
  attempts: integer('attempts').notNull().default(0),
  createdAt: integer('created_at').notNull(),
})
