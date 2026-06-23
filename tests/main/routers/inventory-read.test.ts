// tests/main/routers/inventory-read.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { items, variants } from '../../../src/main/db/schema'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db) // no PIN -> protected open
  caller = createCaller({ db, token: null })
  db.insert(items).values({ branchId: 1, name: 'شاي', searchName: 'شاي', type: 'simple', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 2, reorderLevel: 5 }).run()
})

it('lists items with a low-stock flag', async () => {
  const rows = await caller.inventory.listItems({})
  expect(rows).toHaveLength(1)
  expect(rows[0].lowStock).toBe(true) // qty 2 <= reorder 5
})

it('gets a model item with its variants', async () => {
  db.insert(items).values({ branchId: 1, name: 'عباية', searchName: 'عبايه', type: 'model', unit: 'قطعة', price: 25000, costAvg: 0, qty: 0 }).run()
  db.insert(variants).values({ itemId: 2, size: '54', color: 'أسود', priceOverride: 25000, costAvg: 18000, qty: 1, reorderLevel: 2 }).run()
  const detail = await caller.inventory.getItem({ id: 2 })
  expect(detail.type).toBe('model')
  expect(detail.variants).toHaveLength(1)
  expect(detail.variants[0].lowStock).toBe(true)
})
