import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture } from '../../fixtures/reports-seed'
import { invoices, cashMovements, customers, items, variants, suppliers } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db) })

it('lays down a deterministic reporting fixture', () => {
  expect(db.select().from(invoices).all().length).toBeGreaterThanOrEqual(4)
  expect(db.select().from(cashMovements).all().length).toBeGreaterThanOrEqual(5)
  expect(db.select().from(customers).all().length).toBeGreaterThanOrEqual(2)
  expect(db.select().from(items).all().length).toBeGreaterThanOrEqual(3)
})

it('bakes the documented invariant-consistent balances (locks fixture drift before any report uses it)', () => {
  // The exact balances the invariant suite (V3.8, Plan 2's equations) expects — asserted HERE, at
  // fixture-definition time with NO dependency on Plan 2's checkInvariants, so a drifted seed is caught
  // immediately instead of only at V3.8 (which is skipped in a Plan-3-only worktree). Keep these in
  // lockstep with V3.8's enumerated expectations.
  const cust = (id: number) => db.select().from(customers).where(eq(customers.id, id)).get()!
  const item = (id: number) => db.select().from(items).where(eq(items.id, id)).get()!
  const variant = (id: number) => db.select().from(variants).where(eq(variants.id, id)).get()!
  const supplier = (id: number) => db.select().from(suppliers).where(eq(suppliers.id, id)).get()!
  expect(cust(1).balance).toBe(30000)   // 30000 credit − 0 paid
  expect(cust(2).balance).toBe(10000)   // 15000 credit + (−5000) credit-return
  expect(item(1).qty).toBe(0)
  expect(item(2).qty).toBe(7)           // 10 purchased − 2 sold + (−1) returned
  expect(variant(1).qty).toBe(-1)       // 0 − 1 sold
  expect(variant(2).qty).toBe(8)
  expect(supplier(1).balance).toBe(0)   // cash purchase, no credit
})
