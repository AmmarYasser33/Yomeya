// tests/main/reports/invariants-crosscheck.test.ts
import { it, expect, beforeEach } from 'vitest'
import { sql } from 'drizzle-orm'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture } from '../../fixtures/reports-seed'
import { checkInvariants } from '../../../src/main/lib/invariants'
import { customers } from '../../../src/main/db/schema'

const BRANCH = 1
let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db) })

it('the reporting fixture is invariant-consistent (reports rest on a sound ledger)', () => {
  const r = checkInvariants(db, BRANCH)
  expect(r.ok).toBe(true)
  expect(r.violations).toEqual([])
})

it('the imported check flags a corrupted customer balance', () => {
  db.update(customers).set({ balance: sql`${customers.balance} + 100` }).run()
  const r = checkInvariants(db, BRANCH)
  expect(r.ok).toBe(false)
})
