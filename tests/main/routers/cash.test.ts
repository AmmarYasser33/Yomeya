// tests/main/routers/cash.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { cashMovements } from '../../../src/main/db/schema'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); caller = createCaller({ db, token: null }) })

it('deposit then owner-draw moves the balance', async () => {
  await caller.cash.deposit({ amount: 50000, note: 'افتتاحي' })
  await caller.cash.ownerDraw({ amount: 20000 })
  expect((await caller.cash.drawerBalance()).piastres).toBe(30000)
})

it('lists movements with a running balance', async () => {
  await caller.cash.deposit({ amount: 50000 })
  await caller.cash.ownerDraw({ amount: 20000 })
  const rows = await caller.cash.listMovements({})
  expect(rows[rows.length - 1].runningBalance).toBe(30000)
})

it('reverse posts a signed correction with a mandatory note', async () => {
  const { id } = await caller.cash.deposit({ amount: 50000, note: 'افتتاحي' })
  await caller.cash.reverse({ movementId: id, note: 'إيداع غلط' })
  expect((await caller.cash.drawerBalance()).piastres).toBe(0)
  const rev = db.select().from(cashMovements).all().find((m) => m.reversesMovementId === id)!
  expect(rev.amount).toBe(-50000)
  expect(rev.note).toBe('إيداع غلط')
})

it('reject deposit with a non-positive amount', async () => {
  await expect(caller.cash.deposit({ amount: 0 })).rejects.toThrow()
})

it('reverse refuses an unknown movement', async () => {
  await expect(caller.cash.reverse({ movementId: 9999, note: 'x' })).rejects.toThrow()
})
