import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture } from '../../fixtures/reports-seed'
import { topItems } from '../../../src/main/reports/engine'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db) })

it('ranks best-sellers including the quick-sale line', () => {
  const r = topItems(db, { kind: 'range', fromMs: Date.UTC(2026, 0, 1), toMs: Date.UTC(2026, 11, 31, 23, 59) })
  // sales by item: رز (item 2): 13500 (sale#1) + 15000 (sale#3) = 28500;
  //   عباية variant 1 (item 3): 30000; quick-sale: 2500 − 2500(return) = 0.
  const byName = Object.fromEntries(r.bySales.map((x) => [x.name, x.salesTotal]))
  expect(byName['رز الضحى']).toBe(28500)
  expect(byName['عباية كلوش']).toBe(30000)
})

it('excludes quick-sale lines from the margin column', () => {
  const r = topItems(db, { kind: 'range', fromMs: Date.UTC(2026, 0, 1), toMs: Date.UTC(2026, 11, 31, 23, 59) })
  // margin رز: (13500−10000)+(15000−10000) = 8500; عباية: 30000−20000 = 10000.
  // the quick-sale "بيع متنوع" line must NOT appear in byMargin.
  const marginNames = r.byMargin.map((x) => x.name)
  expect(marginNames).not.toContain('بيع متنوع')
  const byName = Object.fromEntries(r.byMargin.map((x) => [x.name, x.margin]))
  expect(byName['رز الضحى']).toBe(8500)
  expect(byName['عباية كلوش']).toBe(10000)
})

it('surfaces the count of provisional-cost lines rather than distorting margin', () => {
  const r = topItems(db, { kind: 'range', fromMs: Date.UTC(2026, 0, 1), toMs: Date.UTC(2026, 11, 31, 23, 59) })
  // sale#3's line is flagged provisional_cost = 1; its margin still counts but the report flags it.
  expect(r.provisionalCount).toBe(1)
})
