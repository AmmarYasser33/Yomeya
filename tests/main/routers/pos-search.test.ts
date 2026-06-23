// tests/main/routers/pos-search.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { items, variants } from '../../../src/main/db/schema'
import { normalizeArabic } from '../../../src/main/lib/arabic-normalize'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db)
  caller = createCaller({ db, token: null })
  db.insert(items).values({
    branchId: 1, name: 'شاي العروسة', searchName: normalizeArabic('شاي العروسة'),
    type: 'simple', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 10, barcode: '6221031',
  }).run()
})

it('finds an item by normalized arabic name', async () => {
  const hits = await caller.pos.searchItems({ q: 'شاى' }) // alef-maqsura variant
  expect(hits).toHaveLength(1)
  expect(hits[0].name).toBe('شاي العروسة')
  expect(hits[0].price).toBe(4000)
  expect(hits[0].kind).toBe('item')
})

it('finds an item by exact barcode', async () => {
  const hits = await caller.pos.searchItems({ q: '6221031' })
  expect(hits[0].barcode).toBe('6221031')
})

it('round-trips a sale draft through settings', async () => {
  expect(await caller.pos.getDraft()).toBeNull()
  const draft = {
    branchId: 1, customerId: undefined, onCredit: 0, paidCash: 8000,
    lines: [{ itemId: 1, qty: 2, unitPrice: 4000 }],
  }
  await caller.pos.setDraft(draft)
  const got = await caller.pos.getDraft()
  expect(got?.lines[0].itemId).toBe(1)
  expect(got?.paidCash).toBe(8000)
  await caller.pos.clearDraft()
  expect(await caller.pos.getDraft()).toBeNull()
})

it('returns variant hits for a model item', async () => {
  db.insert(items).values({
    branchId: 1, name: 'عباية كلاسيك', searchName: normalizeArabic('عباية كلاسيك'),
    type: 'model', unit: 'قطعة', price: 25000, costAvg: 0, qty: 0,
  }).run()
  db.insert(variants).values({ itemId: 2, size: '54', color: 'أسود', priceOverride: 25000, costAvg: 18000, qty: 3 }).run()
  const hits = await caller.pos.searchItems({ q: 'عبايه' })
  const v = hits.find((h) => h.kind === 'variant')
  expect(v?.variantId).toBe(1)
  expect(v?.qty).toBe(3)
})
