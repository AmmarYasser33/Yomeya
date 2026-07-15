// src/main/db/client.ts
import Database from 'better-sqlite3'
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { eq } from 'drizzle-orm'
import * as schema from './schema'
import { appMeta } from './schema'

export function openDb(path: string): BetterSQLite3Database<typeof schema> {
  const sqlite = new Database(path)
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('synchronous = NORMAL')
  sqlite.pragma('foreign_keys = ON')
  sqlite.pragma('busy_timeout = 5000')
  return drizzle(sqlite, { schema })
}

export function runMigrations(
  db: BetterSQLite3Database<typeof schema>,
  migrationsFolder = 'drizzle',
): void {
  migrate(db, { migrationsFolder })
  ;(db as any).$client.exec('ANALYZE')
}

export function getSchemaVersion(db: BetterSQLite3Database<typeof schema>): number {
  const row = db.select().from(appMeta).where(eq(appMeta.key, 'schema_version')).get()
  return row ? Number(row.value) : 0
}

export function setSchemaVersion(db: BetterSQLite3Database<typeof schema>, n: number): void {
  db.insert(appMeta).values({ key: 'schema_version', value: String(n) })
    .onConflictDoUpdate({ target: appMeta.key, set: { value: String(n) } }).run()
}

export function getAppMeta(db: BetterSQLite3Database<typeof schema>, key: string): string | null {
  return db.select().from(appMeta).where(eq(appMeta.key, key)).get()?.value ?? null
}

export function upsertAppMeta(db: BetterSQLite3Database<typeof schema>, key: string, value: string): void {
  db.insert(appMeta).values({ key, value }).onConflictDoUpdate({ target: appMeta.key, set: { value } }).run()
}

export function deleteAppMeta(db: BetterSQLite3Database<typeof schema>, key: string): void {
  db.delete(appMeta).where(eq(appMeta.key, key)).run()
}

export function closeDb(db: BetterSQLite3Database<typeof schema>): void {
  ;(db as any).$client.close()
}
