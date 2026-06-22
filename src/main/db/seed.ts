import { type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import * as schema from './schema'
import { branches, settings, counters } from './schema'
import { setSchemaVersion } from './client'

export function seed(db: BetterSQLite3Database<typeof schema>): void {
  db.insert(branches)
    .values({ id: 1, name: 'المحل', isDefault: 1 })
    .onConflictDoNothing()
    .run()

  for (const kind of ['sale', 'return', 'purchase'] as const) {
    db.insert(counters)
      .values({ branchId: 1, kind, value: 0 })
      .onConflictDoNothing()
      .run()
  }

  for (const key of ['shop', 'printer', 'backup'] as const) {
    db.insert(settings)
      .values({ key, value: '{}' })
      .onConflictDoNothing()
      .run()
  }

  setSchemaVersion(db, 1)
}
