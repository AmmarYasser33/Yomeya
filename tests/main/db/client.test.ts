// tests/main/db/client.test.ts
import { describe, it, expect } from 'vitest'
import { openDb, runMigrations, getSchemaVersion, setSchemaVersion } from '../../../src/main/db/client'

it('applies foreign_keys + tracks schema version', () => {
  const db = openDb(':memory:'); runMigrations(db)
  expect((db as any).$client.pragma('foreign_keys', { simple: true })).toBe(1)
  setSchemaVersion(db, 1)
  expect(getSchemaVersion(db)).toBe(1)
})
