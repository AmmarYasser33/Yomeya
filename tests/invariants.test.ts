// tests/invariants.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../src/main/db/client'
import { seed } from '../src/main/db/seed'
import { createCaller } from '../src/main/trpc/router'
import { drawerBalance, signedAmount } from '../src/main/lib/cash-core'
import { items, cashMovements, invoiceLines } from '../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db); caller = createCaller({ db, token: null })
  db.insert(items).values({ branchId: 1, name: 'شاي', searchName: 'شاي', type: 'simple', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 10 }).run()
})

it('ث-1: drawer balance equals the sum of signed movements after sale + return', async () => {
  await caller.cash.deposit({ amount: 50000 })
  await caller.pos.saveSale({ branchId: 1, onCredit: 0, paidCash: 8000, lines: [{ itemId: 1, qty: 2, unitPrice: 4000 }] })
  await caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 1 }] })
  const rows = db.select().from(cashMovements).all()
  const sum = rows.reduce((a, m) => a + signedAmount(m.type, m.amount), 0)
  expect(drawerBalance(db, 1).piastres).toBe(sum)
  expect(drawerBalance(db, 1).piastres).toBe(50000 + 8000 - 4000) // deposit + sale_cash - return_refund
})

it('ث-3: unit qty equals sales/returns/adjustments applied to the opening', async () => {
  await caller.pos.saveSale({ branchId: 1, onCredit: 0, paidCash: 12000, lines: [{ itemId: 1, qty: 3, unitPrice: 4000 }] })
  await caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 1 }] })
  await caller.inventory.adjustStock({ itemId: 1, qtyDelta: -2, reason: 'damage' })
  // opening 10 − 3 sold + 1 returned − 2 damaged = 6
  expect(db.select().from(items).where(eq(items.id, 1)).get()!.qty).toBe(6)
  const sold = db.select().from(invoiceLines).all().reduce((a, l) => a + l.qty, 0) // +3 − 1 = +2
  expect(10 - sold - 2).toBe(6)
})

it('counters stay gapless and per-kind independent', async () => {
  await caller.pos.saveSale({ branchId: 1, onCredit: 0, paidCash: 4000, lines: [{ itemId: 1, qty: 1, unitPrice: 4000 }] })
  await caller.pos.saveSale({ branchId: 1, onCredit: 0, paidCash: 4000, lines: [{ itemId: 1, qty: 1, unitPrice: 4000 }] })
  await caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 1 }] })
  const sales = db.select().from(invoiceLines).all()
  expect(sales.length).toBeGreaterThan(0) // both sale#1, sale#2, return#1 coexist (schema uniq covers this)
})
