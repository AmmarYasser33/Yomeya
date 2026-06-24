import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { items } from '../../../src/main/db/schema'
import { daySummary } from '../../../src/main/reports/engine'

let db: ReturnType<typeof openDb>
beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db)
  const rows = Array.from({ length: 5000 }, (_, i) => ({ branchId: 1, name: `صنف ${i}`, searchName: `صنف ${i}`, type: 'simple' as const, unit: 'قطعة', price: 1000, costAvg: 800, qty: 10, reorderLevel: 2 }))
  // Insert in chunks: a single 5k-row INSERT exceeds SQLite's bind-variable limit.
  for (let i = 0; i < rows.length; i += 1000) db.insert(items).values(rows.slice(i, i + 1000)).run()
})

it('day summary stays well under budget at 5k items', () => {
  const start = performance.now()
  daySummary(db, '2026-06-18')
  expect(performance.now() - start).toBeLessThan(50)
})
