// tests/main/invariants/invariants.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { __resetTokens } from '../../../src/main/auth/tokens'
import { checkInvariants } from '../../../src/main/lib/invariants'
import { customers, suppliers, items, stockAdjustments } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>

beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db); __resetTokens()
  db.insert(items).values({
    branchId: 1, name: 'طقم شاي', searchName: 'طقم شاي', type: 'simple',
    unit: 'قطعة', price: 20000, costAvg: 12000, qty: 10, reorderLevel: 0, isActive: 1,
  }).run()
  // Opening stock is movement-tracked so the unitQty invariant (qty = Σpurchased − Σsold ± Σadjusted)
  // reconciles — the cached qty 10 is recorded as a 'count' adjustment, not untracked.
  db.insert(stockAdjustments).values({
    branchId: 1, itemId: 1, qtyDelta: 10, unitCostSnapshot: 12000, valueDelta: 120000, reason: 'count', createdAt: Date.now(),
  }).run()
  db.insert(customers).values({ id: 1, name: 'الحاج سامي', balance: 0 }).run()
  caller = createCaller({ db, token: null })
})

it('holds after a credit sale + partial collection + a credit purchase + partial supplier payment', async () => {
  // customer leg: credit sale 45000, collect 30000 -> balance 15000
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [{ itemId: 1, qty: 1, unitPrice: 45000 }],
    paidCash: 0, onCredit: 45000, total: 45000,
  } as any)
  await caller.parties.collect({ customerId: 1, amount: 30000 })
  // supplier leg (non-vacuous): credit purchase 28800 raising supplier balance, then pay 10000 -> 18800
  const { id: supId } = await caller.parties.createSupplier({ name: 'مخزن النور' })
  await caller.parties.savePurchase({
    branchId: 1, supplierId: supId, lines: [{ itemId: 1, qty: 2, lineTotal: 28800 }],
    total: 28800, paidCash: 0, onCredit: 28800,
  } as any)
  await caller.parties.pay({ supplierId: supId, amount: 10000 })

  const res = checkInvariants(db, 1)
  expect(res.ok).toBe(true)
  expect(res.violations).toHaveLength(0)
  // sanity: the cached balances the invariant checked
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(15000)
  expect(db.select().from(suppliers).where(eq(suppliers.id, supId)).get()!.balance).toBe(18800)
})

it('reports a supplier violation when a balance is corrupted out of band', async () => {
  const { id: supId } = await caller.parties.createSupplier({ name: 'مخزن' })
  await caller.parties.savePurchase({
    branchId: 1, supplierId: supId, lines: [{ itemId: 1, qty: 1, lineTotal: 13000 }],
    total: 13000, paidCash: 0, onCredit: 13000,
  } as any)
  // Corrupt the cached balance directly (simulating drift the invariant must catch).
  db.update(suppliers).set({ balance: 999 }).where(eq(suppliers.id, supId)).run()
  const res = checkInvariants(db, 1)
  expect(res.ok).toBe(false)
  const v = res.violations.find((x) => x.kind === 'supplier' && x.refId === supId)!
  expect(v.expected).toBe(13000) // Σ purchase.on_credit − Σ supplier_payment
  expect(v.actual).toBe(999)
})

it('reports a customer violation when balance drifts from the movement ledger', async () => {
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [{ itemId: 1, qty: 1, unitPrice: 45000 }],
    paidCash: 0, onCredit: 45000, total: 45000,
  } as any)
  db.update(customers).set({ balance: 50000 }).where(eq(customers.id, 1)).run()
  const res = checkInvariants(db, 1)
  expect(res.ok).toBe(false)
  expect(res.violations.some((x) => x.kind === 'customer' && x.refId === 1)).toBe(true)
})
