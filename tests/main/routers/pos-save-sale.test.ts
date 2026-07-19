// tests/main/routers/pos-save-sale.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { items, variants, invoices, invoiceLines, cashMovements, counters, customers } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db)
  caller = createCaller({ db, token: null })
  db.insert(items).values({ branchId: 1, name: 'شاي', searchName: 'شاي', type: 'simple', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 10 }).run()
  db.insert(items).values({ branchId: 1, name: 'رز', searchName: 'رز', type: 'simple', unit: 'قطعة', price: 13500, costAvg: 12000, qty: 5 }).run()
})

it('saves a cash sale: gapless no, cost snapshot, stock decrement, drawer in, non-provisional flag', async () => {
  const { invoice } = await caller.pos.saveSale({
    branchId: 1, onCredit: 0, paidCash: 21500,
    lines: [{ itemId: 1, qty: 2, unitPrice: 4000 }, { itemId: 2, qty: 1, unitPrice: 13500 }],
  })
  expect(invoice.no).toBe(1)
  expect(invoice.total).toBe(21500)
  expect(invoice.paidCash).toBe(21500)
  expect(invoice.onCredit).toBe(0)
  expect(invoice.lines.find((l) => l.itemId === 1)?.unitCost).toBe(3300) // snapshot
  expect(db.select().from(items).where(eq(items.id, 1)).get()!.qty).toBe(8)
  // snapshot taken at positive stock -> provisional_cost = 0
  const ln = db.select().from(invoiceLines).all().find((l) => l.itemId === 1)!
  expect(ln.provisionalCost).toBe(0)
  const mv = db.select().from(cashMovements).all()
  expect(mv).toHaveLength(1)
  expect(mv[0].type).toBe('sale_cash')
  expect(mv[0].amount).toBe(21500)
})

it('saves an item line that also carries a display description (the sale screen sends the name)', async () => {
  // The sale screen attaches the item name as `description` for the cart display, and sends it
  // alongside itemId. invoice_lines requires exactly one target, so saveSale must keep itemId and
  // drop the redundant description (the name is resolved from the item).
  const { invoice } = await caller.pos.saveSale({
    branchId: 1, onCredit: 0, paidCash: 4000,
    lines: [{ itemId: 1, description: 'شاي', qty: 1, unitPrice: 4000 }],
  })
  const ln = invoice.lines[0]
  expect(ln.itemId).toBe(1)
  expect(ln.description).toBeNull()
  expect(ln.name).toBe('شاي')
  expect(db.select().from(items).where(eq(items.id, 1)).get()!.qty).toBe(9) // stock decremented
})

it('saves a variant line sent with both ids + name: targets the variant, decrements the variant', async () => {
  db.insert(items).values({ branchId: 1, name: 'تيشيرت', searchName: 'تيشيرت', type: 'model', unit: 'قطعة', price: 0, costAvg: 0, qty: 0 }).run()
  db.insert(variants).values({ itemId: 3, size: 'L', color: 'أحمر', priceOverride: 9000, costAvg: 7000, qty: 4 }).run()
  // The sale screen sends a variant hit as itemId(parent) + variantId + description(name).
  const { invoice } = await caller.pos.saveSale({
    branchId: 1, onCredit: 0, paidCash: 9000,
    lines: [{ itemId: 3, variantId: 1, description: 'تيشيرت', qty: 1, unitPrice: 9000 }],
  })
  const ln = invoice.lines[0]
  expect(ln.variantId).toBe(1)
  expect(ln.itemId).toBeNull()       // a variant line targets the variant, not its parent item
  expect(ln.description).toBeNull()
  expect(ln.unitCost).toBe(7000)     // the VARIANT's cost snapshot, not the parent's 0
  expect(db.select().from(variants).where(eq(variants.id, 1)).get()!.qty).toBe(3) // variant decremented
  expect(db.select().from(items).where(eq(items.id, 3)).get()!.qty).toBe(0)       // parent item untouched
})

it('quick-sale line has unit_cost = 0', async () => {
  const { invoice } = await caller.pos.saveSale({
    branchId: 1, onCredit: 0, paidCash: 2500,
    lines: [{ description: 'بيع متنوع', qty: 1, unitPrice: 2500 }],
  })
  expect(invoice.lines[0].unitCost).toBe(0)
  expect(invoice.lines[0].itemId).toBeNull()
})

it('applies an invoice discount and balances paid_cash = total', async () => {
  const { invoice } = await caller.pos.saveSale({
    branchId: 1, onCredit: 0, paidCash: 21000, discountKind: 'amount', discountValue: 500,
    lines: [{ itemId: 1, qty: 2, unitPrice: 4000 }, { itemId: 2, qty: 1, unitPrice: 13500 }],
  })
  expect(invoice.subtotal).toBe(21500)
  expect(invoice.total).toBe(21000)
  expect(invoice.paidCash).toBe(21000)
})

it('applies a percent-kind discount: subtotal 21500, 10% -> discount 2150, total 19350', async () => {
  const { invoice } = await caller.pos.saveSale({
    branchId: 1, onCredit: 0, paidCash: 19350, discountKind: 'percent', discountValue: 10,
    lines: [{ itemId: 1, qty: 2, unitPrice: 4000 }, { itemId: 2, qty: 1, unitPrice: 13500 }],
  })
  expect(invoice.subtotal).toBe(21500)
  expect(invoice.total).toBe(19350)
  expect(invoice.discountKind).toBe('percent')
  // The persisted column holds the resolved discount in piastres (2150), not the raw percent input
  // (10) — the same column an 'amount' discount stores its raw piastres value into directly.
  expect(invoice.discountValue).toBe(2150)
  expect(invoice.paidCash).toBe(19350)
})

it('rejects a credit attempt in phase 1 (cash-only)', async () => {
  await expect(caller.pos.saveSale({
    branchId: 1, onCredit: 1000, paidCash: 3000,
    lines: [{ itemId: 1, qty: 1, unitPrice: 4000 }],
  })).rejects.toThrow()
})

it('rejects when paid_cash != total', async () => {
  await expect(caller.pos.saveSale({
    branchId: 1, onCredit: 0, paidCash: 100,
    lines: [{ itemId: 1, qty: 1, unitPrice: 4000 }],
  })).rejects.toThrow()
})

it('allows negative stock and the cost snapshot is taken before decrement', async () => {
  const { invoice } = await caller.pos.saveSale({
    branchId: 1, onCredit: 0, paidCash: 80000,
    lines: [{ itemId: 1, qty: 20, unitPrice: 4000 }],
  })
  expect(db.select().from(items).where(eq(items.id, 1)).get()!.qty).toBe(-10)
  expect(invoice.lines[0].unitCost).toBe(3300)
})

it('flags provisional_cost = 1 when the snapshot is taken at stock <= 0', async () => {
  // drive item 1 to exactly 0, then sell again so the next snapshot reads stock <= 0
  await caller.pos.saveSale({ branchId: 1, onCredit: 0, paidCash: 40000, lines: [{ itemId: 1, qty: 10, unitPrice: 4000 }] })
  expect(db.select().from(items).where(eq(items.id, 1)).get()!.qty).toBe(0)
  await caller.pos.saveSale({ branchId: 1, onCredit: 0, paidCash: 4000, lines: [{ itemId: 1, qty: 1, unitPrice: 4000 }] })
  const lines = db.select().from(invoiceLines).all().filter((l) => l.itemId === 1)
  expect(lines[0].provisionalCost).toBe(0) // first sale, stock was 10
  expect(lines[1].provisionalCost).toBe(1) // second sale, stock was 0 at snapshot
})

it('allows a credit sale after the day is closed — selling is never gated', async () => {
  db.insert(customers).values({ id: 1, name: 'عميل', balance: 0 }).run()
  await caller.close.closeDay({ counted: 0 })
  const { invoice } = await caller.pos.saveSale({
    branchId: 1, customerId: 1, onCredit: 4000, paidCash: 0,
    lines: [{ itemId: 1, qty: 1, unitPrice: 4000 }],
  })
  expect(invoice.onCredit).toBe(4000)
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(4000)
  expect(db.select().from(items).where(eq(items.id, 1)).get()!.qty).toBe(9) // 10 − 1, stock moved
})

it('is atomic: a bad line reserves no counter number and writes no movement', async () => {
  await expect(caller.pos.saveSale({
    branchId: 1, onCredit: 0, paidCash: 4000,
    lines: [{ itemId: 999999, qty: 1, unitPrice: 4000 }], // nonexistent item
  })).rejects.toThrow()
  expect(db.select().from(counters).where(eq(counters.kind, 'sale')).get()!.value).toBe(0)
  expect(db.select().from(invoices).all()).toHaveLength(0)
  expect(db.select().from(cashMovements).all()).toHaveLength(0)
})
