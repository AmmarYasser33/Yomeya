// src/main/services/license/trial.ts
import { sql } from 'drizzle-orm'
import { appMeta } from '../../db/schema'

export interface TrialState {
  firstRunAt: number; daysLeft: number; expired: boolean
  clockRolledBack: boolean; readOnly: boolean
}
export interface SignedStore { get: (k: string) => string | null; set: (k: string, v: string) => void }

const DAY = 24 * 3600 * 1000
const TRIAL_DAYS = 30
const ROLLBACK_MS = 5 * 60 * 1000

function meta(db: any, key: string): string | null {
  const r = db.get(sql`SELECT value FROM app_meta WHERE key = ${key}`) as { value: string } | undefined
  return r ? r.value : null
}
function setMeta(db: any, key: string, value: string): void {
  db.insert(appMeta).values({ key, value }).onConflictDoUpdate({ target: appMeta.key, set: { value } }).run()
}

export function recordFirstRun(db: any, nowMs: number, signedStore: SignedStore): void {
  if (meta(db, 'first_run_at') == null) {
    setMeta(db, 'first_run_at', String(nowMs))
    signedStore.set('first_run_at', String(nowMs)) // tamper-resistant copy (safeStorage in production)
  }
}

export function tickLastSeen(db: any, nowMs: number): void {
  setMeta(db, 'last_seen_at', String(nowMs))
}

export function detectRollback(db: any, nowMs: number): boolean {
  const last = meta(db, 'last_seen_at')
  if (last == null) return false
  return nowMs < Number(last) - ROLLBACK_MS
}

export function trialState(db: any, nowMs: number, signedStore: SignedStore): TrialState {
  // the larger of the db value and the signed copy wins (deleting one doesn't reset the trial)
  const dbVal = meta(db, 'first_run_at')
  const signedVal = signedStore.get('first_run_at')
  const firstRunAt = Math.max(Number(dbVal ?? signedVal ?? nowMs), Number(signedVal ?? dbVal ?? nowMs))
  const elapsedDays = Math.floor((nowMs - firstRunAt) / DAY)
  const daysLeft = Math.max(0, TRIAL_DAYS - elapsedDays)
  const expired = daysLeft <= 0
  const clockRolledBack = detectRollback(db, nowMs)
  return { firstRunAt, daysLeft, expired, clockRolledBack, readOnly: expired || clockRolledBack }
}
