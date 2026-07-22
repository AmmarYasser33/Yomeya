// tests/main/routers/read-only-guard.test.ts
// The money guarantee: under an EXPIRED trial with no license, every money-movement writer must be
// rejected by the Main-side assertWritable backstop BEFORE its transaction opens — so nothing is
// written. A renderer bug (or any IPC caller) cannot book money into an expired trial.
import { it, expect, beforeEach, describe } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { __resetTokens } from '../../../src/main/auth/tokens'
import { __setLicenseDeps, __setSignedStore } from '../../../src/main/services/license'
import { appMeta, customers, suppliers, items, cashMovements, invoices, purchases, dayCloses } from '../../../src/main/db/schema'
import { now } from '../../../src/main/lib/time'

const DAY = 86_400_000

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
let seededMovementId: number

// Snapshot every table a money writer could touch — proving a blocked write leaves ALL of them untouched.
function snapshot(): Record<string, number> {
  return {
    invoices: db.select().from(invoices).all().length,
    cashMovements: db.select().from(cashMovements).all().length,
    purchases: db.select().from(purchases).all().length,
    dayCloses: db.select().from(dayCloses).all().length,
    customerBalance: db.select().from(customers).all().reduce((s, c) => s + c.balance, 0),
    supplierBalance: db.select().from(suppliers).all().reduce((s, x) => s + x.balance, 0),
  }
}

async function expectReadOnly(promise: Promise<unknown>): Promise<void> {
  const err = await promise.then(() => null, (e: unknown) => e)
  expect(err).toBeTruthy()
  expect((err as { code?: string }).code).toBe('FORBIDDEN')
  expect((err as { cause?: { messageKey?: string } }).cause?.messageKey).toBe('license.readOnly')
}

beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db)
  __resetTokens()
  __setLicenseDeps(null)                                // no license wired
  __setSignedStore({ get: () => null, set: () => {} })  // no signed first_run copy — DB value decides
  // EXPIRED trial: first_run 31 days ago -> daysLeft 0 -> readOnly true
  db.insert(appMeta).values({ key: 'first_run_at', value: String(now() - 31 * DAY) }).run()

  // Non-financial prerequisites (party/inventory creation is NOT guarded; seed directly for simplicity):
  db.insert(items).values({
    branchId: 1, name: 'طقم شاي', searchName: 'طقم شاي', type: 'simple',
    unit: 'قطعة', price: 20000, costAvg: 12000, qty: 10, reorderLevel: 0, isActive: 1,
  }).run()
  db.insert(customers).values({ id: 1, name: 'الحاج سامي', balance: 5000 }).run()
  db.insert(suppliers).values({ id: 1, name: 'مخزن النور', balance: 5000 }).run()
  // an existing cash movement so `reverse` has a real target
  seededMovementId = Number(
    db.insert(cashMovements).values({ branchId: 1, type: 'opening_deposit', amount: 5000, createdAt: now() })
      .returning({ id: cashMovements.id }).get().id,
  )

  caller = createCaller({ db, token: null }) // optional-PIN: open until a PIN is set
})

// Each money writer, with an otherwise-valid input that would succeed under a live trial.
const writers: { name: string; call: () => Promise<unknown> }[] = [
  { name: 'pos.saveSale', call: () => caller.pos.saveSale({ branchId: 1, lines: [{ itemId: 1, qty: 1, unitPrice: 1000 }], paidCash: 1000, onCredit: 0 }) },
  { name: 'pos.saveReturn', call: () => caller.pos.saveReturn({ branchId: 1, lines: [], freeLines: [{ description: 'مرتجع', qty: 1, unitPrice: 1000 }] }) },
  { name: 'cash.deposit', call: () => caller.cash.deposit({ amount: 1000 }) },
  { name: 'cash.ownerDraw', call: () => caller.cash.ownerDraw({ amount: 1000 }) },
  { name: 'cash.reverse', call: () => caller.cash.reverse({ movementId: seededMovementId, note: 'إلغاء' }) },
  { name: 'cash.recordExpense', call: () => caller.cash.recordExpense({ amount: 1000, category: 'other' }) },
  { name: 'close.closeDay', call: () => caller.close.closeDay({ counted: 0 }) },
  { name: 'parties.collect', call: () => caller.parties.collect({ customerId: 1, amount: 1000 }) },
  { name: 'parties.pay', call: () => caller.parties.pay({ supplierId: 1, amount: 1000 }) },
  { name: 'parties.savePurchase', call: () => caller.parties.savePurchase({ branchId: 1, lines: [{ itemId: 1, qty: 1, lineTotal: 1000 }], total: 1000, paidCash: 1000, onCredit: 0 } as any) },
]

describe('read-only guard rejects every money writer under an expired trial and writes NOTHING', () => {
  writers.forEach(({ name, call }) => {
    it(`${name} is rejected FORBIDDEN and leaves all tables unchanged`, async () => {
      const before = snapshot()
      await expectReadOnly(call())
      expect(snapshot()).toEqual(before)
    })
  })
})

it('positive control: the SAME writer succeeds on a FRESH-trial caller (guard is not blanket-blocking)', async () => {
  const freshDb = openDb(':memory:'); runMigrations(freshDb); seed(freshDb)
  freshDb.insert(items).values({
    branchId: 1, name: 'طقم شاي', searchName: 'طقم شاي', type: 'simple',
    unit: 'قطعة', price: 20000, costAvg: 12000, qty: 10, reorderLevel: 0, isActive: 1,
  }).run()
  // no first_run_at set -> fresh 30-day trial -> writable
  const freshCaller = createCaller({ db: freshDb, token: null })
  const before = freshDb.select().from(invoices).all().length
  const { invoice } = await freshCaller.pos.saveSale({ branchId: 1, lines: [{ itemId: 1, qty: 1, unitPrice: 1000 }], paidCash: 1000, onCredit: 0 })
  expect(invoice.total).toBe(1000)
  expect(freshDb.select().from(invoices).all().length).toBe(before + 1)
})
