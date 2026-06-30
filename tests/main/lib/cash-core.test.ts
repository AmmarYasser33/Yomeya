// tests/main/lib/cash-core.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { dayCloses, counters, customers } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'
import {
  recordMovement, drawerBalance, bumpCounter, addToCustomerBalance,
  signedSum, expected, closeDiff,
} from '../../../src/main/lib/cash-core'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db) })

it('sums signed movements for the branch drawer balance', () => {
  db.transaction((tx: any) => {
    recordMovement(tx, { branchId: 1, type: 'opening_deposit', amount: 50000, createdAt: 1 })
    recordMovement(tx, { branchId: 1, type: 'sale_cash', amount: 21500, createdAt: 2 })
    recordMovement(tx, { branchId: 1, type: 'expense', amount: 15000, expenseCategory: 'electricity', createdAt: 3 })
  })
  expect(drawerBalance(db, 1).piastres).toBe(50000 + 21500 - 15000)
})

it('records a signed reversal and requires a note', () => {
  let origId = 0
  db.transaction((tx: any) => { origId = recordMovement(tx, { branchId: 1, type: 'expense', amount: 15000, expenseCategory: 'rent', createdAt: 1 }).id })
  // reversal without a note throws
  expect(() => db.transaction((tx: any) =>
    recordMovement(tx, { branchId: 1, type: 'expense', amount: -15000, reversesMovementId: origId, createdAt: 2 }),
  )).toThrow()
  // with a note it succeeds and zeroes the balance
  db.transaction((tx: any) =>
    recordMovement(tx, { branchId: 1, type: 'expense', amount: -15000, reversesMovementId: origId, note: 'غلط', createdAt: 3 }),
  )
  expect(drawerBalance(db, 1).piastres).toBe(0)
})

it('rejects a non-reversal movement with a non-positive amount', () => {
  expect(() => db.transaction((tx: any) =>
    recordMovement(tx, { branchId: 1, type: 'sale_cash', amount: -5, createdAt: 1 }),
  )).toThrow()
})

it('bumps a per-(branch,kind) counter gaplessly via the query builder', () => {
  db.transaction((tx: any) => {
    expect(bumpCounter(tx, 1, 'sale')).toBe(1)
    expect(bumpCounter(tx, 1, 'sale')).toBe(2)
    expect(bumpCounter(tx, 1, 'return')).toBe(1) // independent per kind
  })
  expect(db.select().from(counters).where(eq(counters.kind, 'sale')).get()!.value).toBe(2)
  expect(db.select().from(counters).where(eq(counters.kind, 'return')).get()!.value).toBe(1)
})

it('adds a delta to a customer balance', () => {
  db.insert(customers).values({ name: 'عميل', balance: 0 }).run()
  db.transaction((tx: any) => addToCustomerBalance(tx, 1, 1500))
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(1500)
})

it('computes expected and diff (pure)', () => {
  expect(signedSum([{ amount: 100 }, { amount: -30 }])).toBe(70)
  expect(expected(50000, 21500, 15000)).toBe(56500)
  expect(closeDiff(56000, 56500)).toBe(-500) // عجز
})

it('records a movement even when the day has a close row (no day-lock)', () => {
  db.insert(dayCloses).values({ branchId: 1, businessDate: '2026-06-20', opening: 0, expected: 0, counted: 0, diff: 0, createdAt: 1 }).run()
  expect(() => recordMovement(db, {
    branchId: 1, type: 'opening_deposit', amount: 5000, createdAt: Date.UTC(2026, 5, 20, 9, 0),
  })).not.toThrow()
  expect(drawerBalance(db, 1).piastres).toBe(5000)
})
