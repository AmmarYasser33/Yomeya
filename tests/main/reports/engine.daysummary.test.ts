import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture } from '../../fixtures/reports-seed'
import { daySummary } from '../../../src/main/reports/engine'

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
