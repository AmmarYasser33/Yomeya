import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture, FIXTURE } from '../../fixtures/reports-seed'
import { daySummary } from '../../../src/main/reports/engine'
import { drawerBalance } from '../../../src/main/lib/cash-core'
import { cashMovements } from '../../../src/main/db/schema'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db) })

it('summarizes 2026-06-18: net sales, gross, new credit, expenses, drawer', () => {
  // JUN_18 invoices: sale#3 (+15000) + return#4 (−2500) + return#5 (−5000) = 7500 net sales over 3 invoices.
  // COGS that day: sale#3 (1×10000) + return#4 (0) + return#5 (0) = 10000 → gross −2500.
  // new credit that day: Σ on_credit = sale#3 15000 + return#5 −5000 = 10000 (return#4 on_credit 0).
  // expenses that day: 9300.
  const s = daySummary(db, '2026-06-18')
  expect(s.sales).toBe(7500)
  expect(s.invoiceCount).toBe(3)
  expect(s.grossProfit).toBe(-2500)
  expect(s.newCredit).toBe(10000)
  expect(s.expenses).toBe(9300)
})

it('drawer balance is the signed sum of all cash movements up to the day', () => {
  // up to & incl JUN_18: opening +50000, purchase_cash −260000, sale_cash +16000,
  // return_refund −2500, expense −9300, owner_draw −6500 = −212300.
  const s = daySummary(db, '2026-06-18')
  expect(s.drawerBalance).toBe(-212300)
})

it('drawer matches the canonical cash-core balance through a reversed outflow', () => {
  // A reversal is stored as a NEGATIVE amount under the original type (cash-core.recordMovement).
  // The engine must re-sign by type like cash-core — a reversed expense returns cash to the
  // drawer (+), it is not a second outflow (−). An expense and its reversal net to zero.
  const exp = db.insert(cashMovements)
    .values({ branchId: 1, type: 'expense', amount: 1000, expenseCategory: 'other', note: 'سهو', createdAt: FIXTURE.todayMs })
    .returning({ id: cashMovements.id }).get()
  db.insert(cashMovements)
    .values({ branchId: 1, type: 'expense', amount: -1000, reversesMovementId: exp.id, note: 'إلغاء', createdAt: FIXTURE.todayMs })
    .run()

  const s = daySummary(db, '2026-06-18')
  expect(s.drawerBalance).toBe(-212300) // expense + reversal net to zero → baseline unchanged
  expect(s.drawerBalance).toBe(drawerBalance(db, 1).piastres) // engine ties to the single source
})
