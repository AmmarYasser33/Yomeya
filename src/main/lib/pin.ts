import { randomBytes, scryptSync, timingSafeEqual } from 'crypto'
import { eq } from 'drizzle-orm'
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import * as schema from '../db/schema'

export function hashPin(pin: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(pin, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function verifyPin(pin: string, stored: string): boolean {
  const colonIdx = stored.indexOf(':')
  if (colonIdx === -1) return false
  const salt = stored.slice(0, colonIdx)
  const expectedHex = stored.slice(colonIdx + 1)
  const expected = Buffer.from(expectedHex, 'hex')
  const actual = scryptSync(pin, salt, 64)
  if (actual.length !== expected.length) return false
  return timingSafeEqual(actual, expected)
}

export function isPinConfigured(db: BetterSQLite3Database<typeof schema>): boolean {
  const row = db
    .select()
    .from(schema.settings)
    .where(eq(schema.settings.key, 'pin'))
    .get()
  return row !== undefined && row.value !== null && row.value !== ''
}

let _failCount = 0
let _lockUntilMs = 0

export function registerAttempt(ok: boolean): void {
  if (ok) {
    _failCount = 0
    _lockUntilMs = 0
    return
  }
  _failCount += 1
  if (_failCount % 5 === 0) {
    const exponent = Math.floor(_failCount / 5) - 1
    const durationMs = 30_000 * Math.pow(2, exponent)
    _lockUntilMs = Date.now() + durationMs
  }
}

export function isLockedOut(): boolean {
  return _lockUntilMs > Date.now()
}

export function __resetAttempts(): void {
  _failCount = 0
  _lockUntilMs = 0
}
