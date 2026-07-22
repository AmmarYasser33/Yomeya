// tests/main/services/license/writable.test.ts
// The Main-side read-only backstop: a money write is allowed only when a valid license is installed OR
// the trial is still active (not expired and the clock hasn't been rolled back). Mirrors status().
import { it, expect, beforeEach } from 'vitest'
import { generateKeyPairSync, sign } from 'crypto'
import { openDb, runMigrations } from '../../../../src/main/db/client'
import { seed } from '../../../../src/main/db/seed'
import { appMeta } from '../../../../src/main/db/schema'
import { assertWritable, __setLicenseDeps, __setSignedStore } from '../../../../src/main/services/license'
import { makeMemoryStore } from '../../../../src/main/services/license/store'
import type { LicensePayload } from '../../../../src/main/services/license/verify'

const { publicKey, privateKey } = generateKeyPairSync('ed25519')
const verifyKeyPem = publicKey.export({ type: 'spki', format: 'pem' }) as string
const FP = 'device-fp'
const DAY = 86_400_000

function signLicenseFile(payload: LicensePayload): string {
  const canon = JSON.stringify({ fingerprint: payload.fingerprint, expiresAt: payload.expiresAt, licenseId: payload.licenseId, issuedAt: payload.issuedAt })
  const signatureB64 = sign(null, Buffer.from(canon), privateKey).toString('base64')
  return JSON.stringify({ payload, signatureB64 })
}

let db: ReturnType<typeof openDb>
function setMeta(key: string, value: string) {
  db.insert(appMeta).values({ key, value }).onConflictDoUpdate({ target: appMeta.key, set: { value } }).run()
}

beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db)
  __setLicenseDeps(null) // no license wired by default (the state every existing money test runs in)
  // fresh in-memory signed store per test so a prior test's first_run_at can't leak across cases
  const sig: Record<string, string> = {}
  __setSignedStore({ get: (k) => sig[k] ?? null, set: (k, v) => { sig[k] = v } })
})

it('does NOT throw on a fresh trial with no license wired', () => {
  // no first_run_at set -> firstRunAt defaults to now -> daysLeft 30 -> not expired -> writable
  expect(() => assertWritable(db)).not.toThrow()
})

it('throws license.readOnly (FORBIDDEN) when the trial is expired and no valid license is stored', () => {
  setMeta('first_run_at', String(Date.now() - 31 * DAY)) // past the 30-day trial
  let err: any = null
  try { assertWritable(db) } catch (e) { err = e }
  expect(err).toBeTruthy()
  expect(err.code).toBe('FORBIDDEN')                 // the standard tRPC code
  expect(err.cause.code).toBe('FORBIDDEN')           // the app-error code
  expect(err.cause.messageKey).toBe('license.readOnly')
})

it('throws license.readOnly when the clock was rolled back (last_seen in the future)', () => {
  setMeta('last_seen_at', String(Date.now() + 10 * 60 * 1000)) // now < last - 5min -> rollback
  let err: any = null
  try { assertWritable(db) } catch (e) { err = e }
  expect(err).toBeTruthy()
  expect(err.code).toBe('FORBIDDEN')
  expect(err.cause.messageKey).toBe('license.readOnly')
})

it('does NOT throw when a valid installed license overrides an expired trial', () => {
  const store = makeMemoryStore()
  store.write(JSON.parse(signLicenseFile({ fingerprint: FP, expiresAt: null, licenseId: 'L1', issuedAt: 0 })))
  __setLicenseDeps({ store, fingerprint: () => FP, verifyKeyPem })
  setMeta('first_run_at', String(Date.now() - 31 * DAY)) // trial expired, but the license writes anyway
  expect(() => assertWritable(db)).not.toThrow()
})
