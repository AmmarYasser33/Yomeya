// tests/main/db/client.test.ts
import { it, expect } from 'vitest'
import { join } from 'path'
import { openDb, runMigrations, getSchemaVersion, setSchemaVersion } from '../../../src/main/db/client'

it('applies foreign_keys + tracks schema version', () => {
  const db = openDb(':memory:'); runMigrations(db)
  expect((db as any).$client.pragma('foreign_keys', { simple: true })).toBe(1)
  setSchemaVersion(db, 1)
  expect(getSchemaVersion(db)).toBe(1)
})

it('applies the schema from an absolute app-root-style migrations folder', () => {
  const db = openDb(':memory:')
  runMigrations(db, join(process.cwd(), 'drizzle'))
  expect((db as any).$client.pragma('foreign_keys', { simple: true })).toBe(1)
  setSchemaVersion(db, 1)
  expect(getSchemaVersion(db)).toBe(1)
})

it('throws when the migrations folder does not exist', () => {
  const db2 = openDb(':memory:')
  expect(() => runMigrations(db2, join(process.cwd(), 'no-such-drizzle-dir'))).toThrow()
})
