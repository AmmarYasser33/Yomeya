// tests/main/routers/pos-save-return.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { items, cashMovements, counters, customers, invoices, dayCloses } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'
import { now, businessDate } from '../../../src/main/lib/time'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(async () => {
  db = openDb(':memory:'); runMigrations(db); seed(db)
  caller = createCaller({ db, token: null })
  db.insert(items).values({ branchId: 1, name: 'شاي', searchName: 'شاي', type: 'simple', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 10 }).run()
  await caller.pos.saveSale({ branchId: 1, onCredit: 0, paidCash: 8000, lines: [{ itemId: 1, qty: 2, unitPrice: 4000 }] })
})

it('full return on a cash invoice: negative invoice, stock back, refund out', async () => {
  const { invoice } = await caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 2 }] })
  expect(invoice.kind).toBe('return')
  expect(invoice.no).toBe(1) // return counter is independent
  expect(invoice.total).toBe(-8000)
  expect(invoice.paidCash).toBe(-8000)
  expect(invoice.refInvoiceId).toBe(1)
  expect(invoice.lines[0].qty).toBe(-2)
  expect(invoice.lines[0].unitPrice).toBe(4000) // snapshot of original
  expect(invoice.lines[0].unitCost).toBe(3300)  // snapshot of original
  expect(db.select().from(items).where(eq(items.id, 1)).get()!.qty).toBe(10) // 8 after sale, +2 back
  const refund = db.select().from(cashMovements).where(eq(cashMovements.type, 'return_refund')).get()
  expect(refund!.amount).toBe(8000) // positive, cash out
})

it('partial return caps at remaining quantity', async () => {
  await caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 1 }] })
  await expect(caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 2 }] }))
    .rejects.toThrow() // only 1 remains
})

it('refunds the original NET line total on a discounted sale (not the gross)', async () => {
  // a discounted cash sale: subtotal 21500, discount 500, total 21000.
  db.insert(items).values({ branchId: 1, name: 'رز', searchName: 'رز', type: 'simple', unit: 'قطعة', price: 13500, costAvg: 12000, qty: 5 }).run()
  const { invoice: sale } = await caller.pos.saveSale({
    branchId: 1, onCredit: 0, paidCash: 21000, discountKind: 'amount', discountValue: 500,
    lines: [{ itemId: 1, qty: 2, unitPrice: 4000 }, { itemId: 2, qty: 1, unitPrice: 13500 }],
  })
  expect(sale.subtotal).toBe(21500)
  expect(sale.total).toBe(21000)
  // full return of BOTH lines refunds exactly the discounted total 21000, NOT the gross 21500.
  const { invoice: ret } = await caller.pos.saveReturn({
    branchId: 1, refInvoiceId: sale.id, lines: [{ itemId: 1, qty: 2 }, { itemId: 2, qty: 1 }],
  })
  expect(ret.total).toBe(-21000)
  const refund = db.select().from(cashMovements).where(eq(cashMovements.type, 'return_refund')).get()
  expect(refund!.amount).toBe(21000) // the discounted total, not 21500
})

it('invoice-less return: free line, cost 0, refund out', async () => {
  const { invoice } = await caller.pos.saveReturn({
    branchId: 1, freeLines: [{ description: 'مرتجع متنوع', qty: 1, unitPrice: 2500 }], lines: [],
  })
  expect(invoice.refInvoiceId).toBeNull()
  expect(invoice.lines[0].unitCost).toBe(0)
  expect(invoice.total).toBe(-2500)
  const refund = db.select().from(cashMovements).where(eq(cashMovements.type, 'return_refund')).get()
  expect(refund!.amount).toBe(2500)
})

it('rejects a credit-only return on a closed business day and writes nothing (no-cash writes are day-guarded)', async () => {
  // A full return of a fully-credit sale refunds entirely to the customer book (cash_part 0), so it
  // never reaches recordMovement; without an explicit guard it could mutate state after day close.
  db.insert(customers).values({ id: 1, name: 'عميل', balance: 0 }).run()
  const { invoice: sale } = await caller.pos.saveSale({
    branchId: 1, customerId: 1, onCredit: 8000, paidCash: 0,
    lines: [{ itemId: 1, qty: 2, unitPrice: 4000 }],
  })
  const bd = businessDate(now())
  db.insert(dayCloses).values({ branchId: 1, businessDate: bd, opening: 0, expected: 0, counted: 0, diff: 0, createdAt: now() }).run()
  await expect(caller.pos.saveReturn({ branchId: 1, refInvoiceId: sale.id, lines: [{ itemId: 1, qty: 2 }] }))
    .rejects.toThrow()
  expect(db.select().from(counters).where(eq(counters.kind, 'return')).get()!.value).toBe(0)
  expect(db.select().from(invoices).all().filter((i) => i.kind === 'return')).toHaveLength(0)
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(8000) // return rolled back
  expect(db.select().from(items).where(eq(items.id, 1)).get()!.qty).toBe(6) // 10 - 2 (beforeEach cash sale) - 2 (credit sale); return rolled back
})

it('is atomic: an over-cap return reserves no return counter number', async () => {
  await expect(caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 99 }] }))
    .rejects.toThrow()
  expect(db.select().from(counters).where(eq(counters.kind, 'return')).get()!.value).toBe(0)
})
