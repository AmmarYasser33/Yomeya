// tests/main/routers/inventory-write.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { items, variants } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); caller = createCaller({ db, token: null }) })

it('creates a simple item with a normalized search name', async () => {
  const { id } = await caller.inventory.createItem({ name: 'شاى العروسة', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 10, reorderLevel: 5 })
  const it = db.select().from(items).where(eq(items.id, id)).get()!
  expect(it.searchName).toBe('شاي العروسه') // alef-maqsura + ta-marbuta normalized
})

it('updates an item field', async () => {
  const { id } = await caller.inventory.createItem({ name: 'رز', unit: 'قطعة', price: 13500 })
  await caller.inventory.updateItem({ id, price: 14000 })
  expect(db.select().from(items).where(eq(items.id, id)).get()!.price).toBe(14000)
})

it('creates a model and generates the size x color grid', async () => {
  const { id, variantCount } = await caller.inventory.createModel({
    name: 'عباية كلاسيك', unit: 'قطعة', price: 25000, sizes: ['54', '56'], colors: ['أسود', 'كحلي'],
    reorderLevel: 2, overrides: [{ size: '56', color: 'كحلي', priceOverride: 27000 }],
  })
  expect(variantCount).toBe(4)
  const vs = db.select().from(variants).where(eq(variants.itemId, id)).all()
  expect(vs).toHaveLength(4)
  expect(db.select().from(items).where(eq(items.id, id)).get()!.type).toBe('model')
  expect(vs.find((v: any) => v.size === '56' && v.color === 'كحلي')!.priceOverride).toBe(27000)
})
