import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import type * as schema from './db/schema'
import { openDb, runMigrations, getAppMeta, deleteAppMeta, closeDb } from './db/client'
import { restoreSnapshot as restoreSnapshotFile } from './services/backup/snapshot'
import { bootMigrate, PENDING_UPDATE_SNAPSHOT_KEY } from './services/updater'
import { seed } from './db/seed'
import { setDb } from './trpc/context'
import { createLogger } from './lib/logger'

const log = createLogger('db')

export async function bootDatabase(
  path: string,
  migrationsFolder?: string,
): Promise<{ db: BetterSQLite3Database<typeof schema>; rolledBack: boolean }> {
  log.info('opening database', path)
  const db = openDb(path)
  const { rolledBack } = await bootMigrate(db, {
    getPending: () => getAppMeta(db, PENDING_UPDATE_SNAPSHOT_KEY),
    migrate: (d) => runMigrations(d, migrationsFolder),
    restoreSnapshot: async (snap) => { closeDb(db); await restoreSnapshotFile(path, snap) },
    clearPending: () => deleteAppMeta(db, PENDING_UPDATE_SNAPSHOT_KEY),
  })
  if (rolledBack) {
    log.error('post-update migration failed; database restored to the pre-update snapshot')
    return { db, rolledBack: true }   // db handle is CLOSED here — the caller must quit, not use db
  }
  log.debug('migrations applied')
  seed(db)
  log.debug('seed complete')
  setDb(db)
  return { db, rolledBack: false }
}
