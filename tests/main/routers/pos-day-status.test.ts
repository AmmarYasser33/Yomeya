// tests/main/routers/pos-day-status.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { now, businessDate } from '../../../src/main/lib/time'
import { dayCloses } from '../../../src/main/db/schema'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => {
  db = openDb(':memory:')
  runMigrations(db)
  seed(db)
  caller = createCaller({ db, token: null })
})

it('dayStatus reports the day open on a fresh business day', async () => {
  const s = await caller.pos.dayStatus()
  expect(s.closed).toBe(false)
  expect(s.businessDate).toBe(businessDate(now()))
})

it('dayStatus reports closed once today is closed', async () => {
  const bd = businessDate(now())
  db.insert(dayCloses)
    .values({ branchId: 1, businessDate: bd, opening: 0, expected: 0, counted: 0, diff: 0, createdAt: now() })
    .run()
  const s = await caller.pos.dayStatus()
  expect(s.closed).toBe(true)
  expect(s.businessDate).toBe(bd)
})
