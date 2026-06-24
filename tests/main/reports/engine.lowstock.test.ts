// tests/main/reports/engine.lowstock.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture } from '../../fixtures/reports-seed'
import { lowStock } from '../../../src/main/reports/engine'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db) })

it('lists the low simple item and the low variant, at variant granularity', () => {
  const rows = lowStock(db)
  // شاي (item 1) qty 2 <= reorder 5 → low item. رز (item 2) qty 40 > 5 → not.
  // variant 54 أسود qty 1 <= 3 → low. variant 56 كحلي qty 8 > 3 → not.
  const names = rows.map((r) => r.name)
  expect(names).toContain('شاي العروسة')
  expect(names.some((n) => n.includes('54') && n.includes('أسود'))).toBe(true)
  expect(names).not.toContain('رز الضحى')
  expect(rows.find((r) => r.level === 'variant')?.variantId).toBe(1)
})
