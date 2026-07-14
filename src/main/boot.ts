import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import type * as schema from './db/schema'
import { openDb, runMigrations } from './db/client'
import { seed } from './db/seed'
import { setDb } from './trpc/context'
import { createLogger } from './lib/logger'

const log = createLogger('db')

export function bootDatabase(
  path: string,
  migrationsFolder?: string,
): BetterSQLite3Database<typeof schema> {
  log.info('opening database', path)
  const db = openDb(path)
  runMigrations(db, migrationsFolder)
  log.debug('migrations applied')
  seed(db)
  log.debug('seed complete')
  setDb(db)
  return db
}
