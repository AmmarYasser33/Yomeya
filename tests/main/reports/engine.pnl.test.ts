import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture } from '../../fixtures/reports-seed'
import { monthlyPnl } from '../../../src/main/reports/engine'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db) })

it('computes May P&L: sales − COGS = gross, − expenses − shrinkage = net, owner-draw separate', () => {
  // May sales: sale#1 total 16000 (MAY_25) + sale#2 total 30000 (MAY_05) = 46000.
  // May COGS: line costs in May = (1×10000)+(quick 0) [sale#1] + (1×20000) [sale#2] = 30000.
  // No expenses/owner-draw/shrinkage in May (those are JUN_18). gross = 16000.
  const p = monthlyPnl(db, '2026-05')
  expect(p.sales).toBe(46000)
  expect(p.cogs).toBe(30000)
  expect(p.grossProfit).toBe(16000)
  expect(p.expenses).toBe(0)
  expect(p.shrinkage).toBe(0)
  expect(p.netProfit).toBe(16000)
  expect(p.ownerDraw).toBe(0)
  expect(p.provisionalCount).toBe(0) // no provisional-cost line in May
  expect(p.provisionalSubtotal).toBe(0)
})

it('computes June P&L: returns reduce sales+COGS, shrinkage and owner-draw appear', () => {
  // June: sale#3 total 15000; return#4 −2500; return#5 (credit note) −5000 → net sales 7500.
  // COGS June: sale#3 (1×10000) + return#4 quick (0) + return#5 credit-note line (−1×0=0) = 10000.
  // gross = 7500 − 10000 = −2500. expenses 9300. shrinkage 10000 (value_delta −10000 → loss +10000).
  // net = −2500 − 9300 − 10000 = −21800. owner_draw 6500 (separate).
  const p = monthlyPnl(db, '2026-06')
  expect(p.sales).toBe(7500)
  expect(p.cogs).toBe(10000)
  expect(p.grossProfit).toBe(-2500)
  expect(p.expenses).toBe(9300)
  expect(p.shrinkage).toBe(10000)
  expect(p.netProfit).toBe(-21800)
  expect(p.ownerDraw).toBe(6500)
  expect(p.provisionalCount).toBe(1)          // sale#3's line is flagged provisional_cost = 1
  expect(p.provisionalSubtotal).toBe(15000)   // its line total — surfaced, totals unchanged
})
