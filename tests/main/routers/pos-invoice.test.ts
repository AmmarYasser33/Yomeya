// tests/main/routers/pos-invoice.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { items } from '../../../src/main/db/schema'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(async () => {
  db = openDb(':memory:'); runMigrations(db); seed(db)
  caller = createCaller({ db, token: null })
  db.insert(items).values({ branchId: 1, name: 'شاي', searchName: 'شاي', type: 'simple', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 10 }).run()
  await caller.pos.saveSale({ branchId: 1, onCredit: 0, paidCash: 4000, lines: [{ itemId: 1, qty: 1, unitPrice: 4000 }] })
})

it('gets an invoice by id with its lines', async () => {
  const inv = await caller.pos.getInvoice({ id: 1 })
  expect(inv.no).toBe(1)
  expect(inv.lines).toHaveLength(1)
  expect(inv.lines[0].name).toBe('شاي')
})

it('throws NOT_FOUND for an unknown invoice', async () => {
  await expect(caller.pos.getInvoice({ id: 9999 })).rejects.toThrow()
})

it('finds a returnable sale by invoice number', async () => {
  const hits = await caller.pos.findReturnable({ q: '1' })
  expect(hits.some((h) => h.no === 1 && h.kind === 'sale')).toBe(true)
})

it('finds a returnable sale by item name', async () => {
  // the seeded sale (beforeEach) sold item "شاي"; search by an alef-maqsura variant of the name
  const hits = await caller.pos.findReturnable({ q: 'شاى' })
  expect(hits.some((h) => h.no === 1 && h.kind === 'sale')).toBe(true)
})
