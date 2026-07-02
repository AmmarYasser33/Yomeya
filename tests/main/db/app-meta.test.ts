// tests/main/db/app-meta.test.ts
import { it, expect } from 'vitest'
import { openDb, runMigrations, getAppMeta, upsertAppMeta, deleteAppMeta } from '../../../src/main/db/client'

it('round-trips app_meta key/value pairs', () => {
  const db = openDb(':memory:'); runMigrations(db)

  expect(getAppMeta(db, 'missing_key')).toBeNull()

  upsertAppMeta(db, 'foo', 'bar')
  expect(getAppMeta(db, 'foo')).toBe('bar')

  upsertAppMeta(db, 'foo', 'baz')
  expect(getAppMeta(db, 'foo')).toBe('baz')

  deleteAppMeta(db, 'foo')
  expect(getAppMeta(db, 'foo')).toBeNull()
})
