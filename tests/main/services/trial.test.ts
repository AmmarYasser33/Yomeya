// tests/main/services/trial.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { recordFirstRun, tickLastSeen, detectRollback, trialState } from '../../../src/main/services/license/trial'

let db: ReturnType<typeof openDb>
const DAY = 24 * 3600 * 1000
let signed: Record<string, string>
const store = { get: (k: string) => signed[k] ?? null, set: (k: string, v: string) => { signed[k] = v } }
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); signed = {} })

it('records first run to app_meta and the signed store', () => {
  recordFirstRun(db, 1000, store)
  expect(store.get('first_run_at')).toBe('1000')
  const st = trialState(db, 1000, store)
  expect(st.firstRunAt).toBe(1000)
  expect(st.daysLeft).toBe(30)
  expect(st.readOnly).toBe(false)
})

it('goes read-only after the 30-day trial expires', () => {
  recordFirstRun(db, 0, store)
  const st = trialState(db, 31 * DAY, store)
  expect(st.expired).toBe(true)
  expect(st.daysLeft).toBe(0)
  expect(st.readOnly).toBe(true)
})

it('detects a clock rollback beyond 5 minutes', () => {
  recordFirstRun(db, 10 * DAY, store)
  tickLastSeen(db, 10 * DAY)
  expect(detectRollback(db, 10 * DAY - 6 * 60 * 1000)).toBe(true)
  expect(detectRollback(db, 10 * DAY + 1000)).toBe(false)
})

it('a rollback forces read-only even within the trial window', () => {
  recordFirstRun(db, 10 * DAY, store)
  tickLastSeen(db, 10 * DAY)
  const st = trialState(db, 10 * DAY - 6 * 60 * 1000, store)
  expect(st.clockRolledBack).toBe(true)
  expect(st.readOnly).toBe(true)
})
