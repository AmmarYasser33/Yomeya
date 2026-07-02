import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../../src/main/db/client'
import { seed } from '../../../../src/main/db/seed'
import { createCaller } from '../../../../src/main/trpc/router'
import { cashMovements } from '../../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db) })

it('the opening-drawer deposit records an opening_deposit movement attributable at day-close', async () => {
  const caller = createCaller({ db, token: null })
  await caller.cash.deposit({ amount: 50000 }) // 500.00 ج.م — what the wizard sends
  const mv = db.select().from(cashMovements).where(eq(cashMovements.type, 'opening_deposit')).all()
  expect(mv).toHaveLength(1)
  expect(mv[0].amount).toBe(50000)
  // Attributable at day-close: the deposit flows into the EXPECTED drawer total and the cash-in
  // breakdown. NOT `opening` — after the sell-anytime / owner-timed-sessions rework, `opening` is the
  // PRIOR session's counted amount (close.ts: `opening = last ? last.counted : 0`), which is 0 on a
  // fresh DB. The opening_deposit is an inflow of THIS session, so it lands in expected/breakdown.in.
  const expected = await caller.close.getExpected()
  expect(expected.opening).toBe(0)            // no prior close yet
  expect(expected.breakdown.in).toBe(50000)   // counted as a cash inflow
  expect(expected.expected).toBe(50000)       // opening (0) + signed movements (+50000)
})
