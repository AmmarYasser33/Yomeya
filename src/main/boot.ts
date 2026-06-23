import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import type * as schema from './db/schema'
import { openDb, runMigrations } from './db/client'
import { seed } from './db/seed'
import { setDb } from './trpc/context'

export function bootDatabase(path: string): BetterSQLite3Database<typeof schema> {
  const db = openDb(path)
  runMigrations(db)
  seed(db)
  setDb(db)
  return db
}
