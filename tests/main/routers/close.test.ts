// tests/main/routers/close.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { cashMovements, appMeta } from '../../../src/main/db/schema'
import { isNotNull, eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(async () => {
  db = openDb(':memory:'); runMigrations(db); seed(db); caller = createCaller({ db, token: null })
  await caller.cash.deposit({ amount: 50000 })
})

it('computes the expected drawer for an open day', async () => {
  const exp = await caller.close.getExpected()
  expect(exp.opening).toBe(0)        // no prior close
  expect(exp.expected).toBe(50000)   // opening 0 + in 50000
  expect(exp.breakdown.in).toBe(50000)
})

it('closes the day: links movements, records a diff adjustment, carries forward', async () => {
  const { dayClose } = await caller.close.closeDay({ counted: 49500, note: 'عجز بسيط' }) // عجز 500
  expect(dayClose.expected).toBe(50000)
  expect(dayClose.counted).toBe(49500)
  expect(dayClose.diff).toBe(-500)
  // the open movements are now linked
  expect(db.select().from(cashMovements).where(isNotNull(cashMovements.dayCloseId)).all().length).toBeGreaterThan(0)
  // a close_adjustment was posted for the diff
  const adj = db.select().from(cashMovements).all().find((m) => m.type === 'close_adjustment')!
  expect(adj.amount).toBe(-500) // signed reversal-style; note required
  // last close reflects it
  expect((await caller.close.lastClose())!.counted).toBe(49500)
})

it('next-day expected carries the prior counted as opening', async () => {
  await caller.close.closeDay({ counted: 50000 })
  // today is now locked; simulate a NEXT-day deposit by writing the movement directly with a
  // timestamp on the following business day (the router uses now() internally and would, correctly,
  // refuse a same-day write after close). getExpected sums the unlinked (post-close) movements.
  db.insert(cashMovements).values({
    branchId: 1, type: 'opening_deposit', amount: 10000, dayCloseId: null,
    createdAt: Date.now() + 24 * 3600 * 1000,
  }).run()
  const exp = await caller.close.getExpected()
  expect(exp.opening).toBe(50000)
  expect(exp.expected).toBe(60000)
})

it('exactly-zero diff posts no adjustment', async () => {
  await caller.close.closeDay({ counted: 50000 })
  expect(db.select().from(cashMovements).all().some((m) => m.type === 'close_adjustment')).toBe(false)
})

it('rejects closing an already-closed business day', async () => {
  await caller.close.closeDay({ counted: 50000 })
  // a second close of the same business day must be refused (CONFLICT)
  await expect(caller.close.closeDay({ counted: 50000 })).rejects.toThrow()
})

it('writes the light drawer invariant result to app_meta on close', async () => {
  await caller.close.closeDay({ counted: 49500, note: 'عجز' }) // diff -500 posts a close_adjustment
  const row = db.select().from(appMeta).where(eq(appMeta.key, 'last_close_invariant_ok')).get()!
  expect(row.value).toBe('1') // drawer still equals Σ signed movements (the adjustment balances it)
})
