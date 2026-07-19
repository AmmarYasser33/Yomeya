// tests/main/routers/pos-quick-items.test.ts
// The sale screen's quick grid ("top used" products) is fed by pos.quickItems: best-sellers first,
// falling back to active items so a shop that just added products still sees tiles (the grid used to
// be fed searchItems({q:''}), which always returns [] — so it was permanently empty).
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { items, invoices, invoiceLines } from '../../../src/main/db/schema'
import { normalizeArabic } from '../../../src/main/lib/arabic-normalize'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
let invNo = 0

function addItem(name: string, price: number, isActive = 1, costAvg = 0): number {
  const r = db.insert(items).values({
    branchId: 1, name, searchName: normalizeArabic(name),
    type: 'simple', unit: 'قطعة', price, costAvg, qty: 10, isActive,
  }).run()
  return Number(r.lastInsertRowid)
}

function sellItem(itemId: number, qty: number): void {
  invNo += 1
  const total = qty * 1000
  const r = db.insert(invoices).values({
    branchId: 1, no: invNo, kind: 'sale', subtotal: total, total, paidCash: total, onCredit: 0, createdAt: 1_700_000_000_000 + invNo,
  }).run()
  db.insert(invoiceLines).values({
    invoiceId: Number(r.lastInsertRowid), itemId, qty, unitPrice: 1000, unitCost: 0, total,
  }).run()
}

beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db)
  caller = createCaller({ db, token: null })
  invNo = 0
})

it('returns active items even with no sales yet — a fresh shop still shows product tiles', async () => {
  addItem('شاي', 4000)
  addItem('سكر', 3800)
  const hits = await caller.pos.quickItems()
  expect(hits.length).toBe(2)
  expect(hits.map((h) => h.name).sort()).toEqual(['سكر', 'شاي'].sort())
  expect(hits.every((h) => typeof h.price === 'number')).toBe(true)
})

it('carries each tile\'s costAvg — so a grid-added line can trigger the below-cost warning', async () => {
  addItem('شاي', 4000, 1, 3000)
  const hits = await caller.pos.quickItems()
  expect(hits[0].costAvg).toBe(3000)
})

it('excludes inactive items', async () => {
  addItem('نشط', 1000, 1)
  addItem('موقوف', 1000, 0)
  const hits = await caller.pos.quickItems()
  expect(hits.map((h) => h.name)).toEqual(['نشط'])
})

it('ranks best-sellers first by units sold', async () => {
  const a = addItem('أ', 1000)
  const b = addItem('ب', 1000)
  const c = addItem('ج', 1000)
  sellItem(a, 2)
  sellItem(b, 9)
  // c never sold
  const hits = await caller.pos.quickItems()
  expect(hits[0].itemId).toBe(b) // most sold
  expect(hits[1].itemId).toBe(a) // less sold
  expect(hits[2].itemId).toBe(c) // unsold, still listed
})

it('limits the grid to 12 tiles', async () => {
  for (let i = 0; i < 15; i++) addItem(`صنف ${i}`, 1000)
  const hits = await caller.pos.quickItems()
  expect(hits.length).toBe(12)
})
