import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations, getSchemaVersion } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { branches, counters } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db) })

it('seeds one branch, three counters, version 1', () => {
  expect(db.select().from(branches).all()).toHaveLength(1)
  expect(db.select().from(counters).where(eq(counters.branchId, 1)).all()).toHaveLength(3)
  expect(getSchemaVersion(db)).toBe(1)
})
it('is idempotent', () => { seed(db); expect(db.select().from(branches).all()).toHaveLength(1) })
