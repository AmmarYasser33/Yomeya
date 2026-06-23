// tests/main/routers/inventory-adjust.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { items, stockAdjustments } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db); caller = createCaller({ db, token: null })
  db.insert(items).values({ branchId: 1, name: 'شاي', searchName: 'شاي', type: 'simple', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 10 }).run()
})

it('records a damage adjustment with a stable value snapshot', async () => {
  await caller.inventory.adjustStock({ itemId: 1, qtyDelta: -3, reason: 'damage', note: 'كسر' })
  const adj = db.select().from(stockAdjustments).get()!
  expect(adj.qtyDelta).toBe(-3)
  expect(adj.unitCostSnapshot).toBe(3300)
  expect(adj.valueDelta).toBe(-9900) // -3 * 3300, frozen
  expect(db.select().from(items).where(eq(items.id, 1)).get()!.qty).toBe(7)
})

it('value_delta does not move when cost_avg later changes', async () => {
  await caller.inventory.adjustStock({ itemId: 1, qtyDelta: -2, reason: 'count' })
  db.update(items).set({ costAvg: 9999 }).where(eq(items.id, 1)).run()
  expect(db.select().from(stockAdjustments).get()!.valueDelta).toBe(-6600) // still -2*3300
})

it('rejects an adjustment naming neither item nor variant', async () => {
  await expect(caller.inventory.adjustStock({ qtyDelta: -1, reason: 'other' } as any)).rejects.toThrow()
})
