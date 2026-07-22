// tests/main/services/license/router.test.ts
import { it, expect, beforeEach, vi } from 'vitest'
import { generateKeyPairSync, sign } from 'crypto'
import { openDb, runMigrations } from '../../../../src/main/db/client'
import { seed } from '../../../../src/main/db/seed'
import { appMeta } from '../../../../src/main/db/schema'
import { router } from '../../../../src/main/trpc/router'
// licenseRouter is the existing const router (trialState only). This test exercises the appended
// status/deviceCode/activate procedures on the SAME router. There is NO factory — license-verify
// deps are injected via the module setter __setLicenseDeps, exactly like __setSignedStore for the
// trial store.
import { licenseRouter, __setLicenseDeps, __setLicenseIoDeps, __setSignedStore, formatDeviceCode } from '../../../../src/main/services/license'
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
// The router uses the real now()=Date.now() (not injectable), so anchor first_run_at RELATIVE to
// Date.now() instead of freezing time — this matches the production router exactly.
const caller = () => router({ license: licenseRouter }).createCaller({ db, token: null })

beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db)
  // fresh in-memory signed-store per test so a prior test's first_run_at can't leak across cases
  const sig: Record<string, string> = {}
  __setSignedStore({ get: (k) => sig[k] ?? null, set: (k, v) => { sig[k] = v } })
})

it('returns a device code derived from the fingerprint', async () => {
  __setLicenseDeps({ store: makeMemoryStore(), fingerprint: () => FP, verifyKeyPem })
  const out = await caller().license.deviceCode()
  expect(out.code).toContain(FP.slice(0, 6).toUpperCase()) // code is upper-cased
})

it('reports trial mode and derives status().mode from trialState()', async () => {
  __setLicenseDeps({ store: makeMemoryStore(), fingerprint: () => FP, verifyKeyPem })
  setMeta('first_run_at', String(Date.now() - 5 * DAY)) // 5 days into the 30-day trial
  const c = caller()
  const out = await c.license.status()
  expect(out.mode).toBe('trial')
  expect(out.activated).toBe(false)
  const trial = await c.license.trialState() // the existing superset shape
  expect(trial.daysLeft).toBe(25) // 30 - 5
  expect(trial.readOnly).toBe(false)
  expect(trial.expired).toBe(false)
})

it('drops to readonly when the trial is over (trialState.readOnly) and no license is stored', async () => {
  __setLicenseDeps({ store: makeMemoryStore(), fingerprint: () => FP, verifyKeyPem })
  setMeta('first_run_at', String(Date.now() - 40 * DAY)) // past the 30-day trial
  const c = caller()
  expect((await c.license.trialState()).readOnly).toBe(true)
  expect((await c.license.status()).mode).toBe('readonly') // derived, not re-computed
})

it('activates with a valid signed license and then reports active', async () => {
  const store = makeMemoryStore()
  __setLicenseDeps({ store, fingerprint: () => FP, verifyKeyPem })
  const file = signLicenseFile({ fingerprint: FP, expiresAt: null, licenseId: 'L1', issuedAt: 0 })
  const c = caller()
  const r = await c.license.activate({ licenseFile: file })
  expect(r.result).toBe('ok')
  expect((await c.license.status()).mode).toBe('active')
})

it('rejects activation of a license bound to a different device', async () => {
  __setLicenseDeps({ store: makeMemoryStore(), fingerprint: () => FP, verifyKeyPem })
  const file = signLicenseFile({ fingerprint: 'WRONG', expiresAt: null, licenseId: 'L1', issuedAt: 0 })
  await expect(caller().license.activate({ licenseFile: file })).rejects.toThrow()
})

it('clearing a stored license drops status() back to trial (transfer-by-clear)', async () => {
  const store = makeMemoryStore()
  __setLicenseDeps({ store, fingerprint: () => FP, verifyKeyPem })
  setMeta('first_run_at', String(Date.now() - 5 * DAY))
  const c = caller()
  await c.license.activate({ licenseFile: signLicenseFile({ fingerprint: FP, expiresAt: null, licenseId: 'L1', issuedAt: 0 }) })
  expect((await c.license.status()).mode).toBe('active')
  store.clear()
  expect((await c.license.status()).mode).toBe('trial')
})

it('deviceQr encodes the same formatted device code deviceCode returns, via the injected toSvg', async () => {
  const toSvg = vi.fn(() => '<svg>QR</svg>')
  __setLicenseDeps({ store: makeMemoryStore(), fingerprint: () => FP, verifyKeyPem })
  __setLicenseIoDeps({ toSvg, pickLicenseFile: vi.fn() })
  const c = caller()
  const out = await c.license.deviceQr()
  expect(out.svg).toBe('<svg>QR</svg>')
  // parity: the QR encodes the exact string deviceCode returns for this fingerprint
  const expectedText = (await c.license.deviceCode()).code
  expect(expectedText).toBe(formatDeviceCode(FP))
  expect(toSvg).toHaveBeenCalledWith({ bcid: 'qrcode', text: expectedText, scale: 3 })
})

it('importLicenseFile returns { licenseFile: null } when the user cancels the dialog', async () => {
  __setLicenseDeps({ store: makeMemoryStore(), fingerprint: () => FP, verifyKeyPem })
  __setLicenseIoDeps({ toSvg: vi.fn(), pickLicenseFile: vi.fn().mockResolvedValue(null) })
  const out = await caller().license.importLicenseFile()
  expect(out).toEqual({ licenseFile: null })
})

it('importLicenseFile rejects an oversize file with the license.malformed envelope', async () => {
  __setLicenseDeps({ store: makeMemoryStore(), fingerprint: () => FP, verifyKeyPem })
  __setLicenseIoDeps({ toSvg: vi.fn(), pickLicenseFile: vi.fn().mockResolvedValue('x'.repeat(64 * 1024 + 1)) })
  const err = await caller().license.importLicenseFile().catch((e: unknown) => e)
  expect((err as { cause?: { messageKey?: string } }).cause?.messageKey).toBe('license.malformed')
})

it('importLicenseFile returns the chosen file content when a small valid file is picked', async () => {
  const content = '{"payload":{},"signatureB64":"x"}'
  __setLicenseDeps({ store: makeMemoryStore(), fingerprint: () => FP, verifyKeyPem })
  __setLicenseIoDeps({ toSvg: vi.fn(), pickLicenseFile: vi.fn().mockResolvedValue(content) })
  const out = await caller().license.importLicenseFile()
  expect(out).toEqual({ licenseFile: content })
})
