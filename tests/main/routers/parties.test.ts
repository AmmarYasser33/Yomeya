// tests/main/routers/parties.test.ts  (credit/mixed-sale portion — more specs appended in later tasks)
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { __resetTokens } from '../../../src/main/auth/tokens'
import { customers, cashMovements, items } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>

beforeEach(() => {
  db = openDb(':memory:')
  runMigrations(db)
  seed(db)
  __resetTokens()
  // a stocked item and a customer to sell to
  db.insert(items).values({
    branchId: 1, name: 'طقم شاي', searchName: 'طقم شاي', type: 'simple',
    unit: 'قطعة', price: 20000, costAvg: 12000, qty: 10, reorderLevel: 0, isActive: 1,
  }).run()
  db.insert(customers).values({ id: 1, name: 'الحاج سامي', balance: 0 }).run()
  caller = createCaller({ db, token: null }) // optional-PIN: open until a PIN is set
})

const line = { itemId: 1, qty: 1, unitPrice: 23500 }

it('accepts a fully on-credit sale and raises the customer balance, no cash moves', async () => {
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [line], paidCash: 0, onCredit: 23500,
  })
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(23500)
  expect(db.select().from(cashMovements).all()).toHaveLength(0)
})

it('accepts a mixed sale: cash leg moves the drawer, credit leg the book', async () => {
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [line], paidCash: 13500, onCredit: 10000,
  })
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(10000)
  const moves = db.select().from(cashMovements).all()
  expect(moves).toHaveLength(1)
  expect(moves[0].type).toBe('sale_cash')
  expect(moves[0].amount).toBe(13500)
})

it('rejects a credit sale with no customer', async () => {
  await expect(
    caller.pos.saveSale({
      branchId: 1, lines: [line], paidCash: 0, onCredit: 23500,
    }),
  ).rejects.toThrow()
})

it('rejects when paid_cash + on_credit != total', async () => {
  await expect(
    caller.pos.saveSale({
      branchId: 1, customerId: 1, lines: [line], paidCash: 3000, onCredit: 3000,
    }),
  ).rejects.toThrow()
})
