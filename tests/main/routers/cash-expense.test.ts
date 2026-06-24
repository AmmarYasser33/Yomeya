// tests/main/routers/cash-expense.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { __resetTokens } from '../../../src/main/auth/tokens'
import { cashMovements } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db); __resetTokens()
  caller = createCaller({ db, token: null })
})

it('records an expense movement with its category and note', async () => {
  const { id } = await caller.cash.recordExpense({ amount: 41000, category: 'electricity', note: 'فاتورة شهر مايو' })
  const mv = db.select().from(cashMovements).where(eq(cashMovements.id, id)).get()!
  expect(mv.type).toBe('expense')
  expect(mv.amount).toBe(41000)
  expect(mv.expenseCategory).toBe('electricity')
  expect(mv.note).toBe('فاتورة شهر مايو')
})

it('defaults the category to other when omitted', async () => {
  const { id } = await caller.cash.recordExpense({ amount: 5000 })
  const mv = db.select().from(cashMovements).where(eq(cashMovements.id, id)).get()!
  expect(mv.expenseCategory).toBe('other')
})

it('rejects a non-positive amount', async () => {
  await expect(caller.cash.recordExpense({ amount: 0, category: 'rent' })).rejects.toThrow()
  await expect(caller.cash.recordExpense({ amount: -100, category: 'rent' })).rejects.toThrow()
})

it('rejects an out-of-enum category', async () => {
  await expect(caller.cash.recordExpense({ amount: 5000, category: 'travel' as any })).rejects.toThrow()
})
