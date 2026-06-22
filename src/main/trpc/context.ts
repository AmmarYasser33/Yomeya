import type { CreateContextOptions } from 'electron-trpc/main'
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import type * as schema from '../db/schema'

export type Ctx = {
  db: BetterSQLite3Database<typeof schema>
  token: string | null
}

let _db: BetterSQLite3Database<typeof schema> | null = null

export function setDb(db: BetterSQLite3Database<typeof schema>): void {
  _db = db
}

export function createContext({ event: _event }: CreateContextOptions): Promise<Ctx> {
  if (_db === null) throw new Error('db not initialised before createContext')
  // token will arrive via the renderer link's per-request meta once auth wiring lands; null ⇒ no active session
  const token = null
  return Promise.resolve({ db: _db, token })
}
