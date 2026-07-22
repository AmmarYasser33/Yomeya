// src/main/services/license/index.ts
import { z } from 'zod'
import { router, publicProcedure } from '../../trpc/trpc'
import { appError } from '../../trpc/errors'
import { trialState, recordFirstRun, type SignedStore } from './trial'
import { now } from '../../lib/time'
import { verifyLicense, type SignedLicense } from './verify'
import type { LicenseStore } from './store'
import type { Ctx } from '../../trpc/context'

// ── existing trial-state seam (unchanged) ──────────────────────────────
// In production this seam is backed by Electron safeStorage; tests inject their own.
const memSigned: Record<string, string> = {}
let SIGNED: SignedStore = { get: (k) => memSigned[k] ?? null, set: (k, v) => { memSigned[k] = v } }
export function __setSignedStore(s: SignedStore): void { SIGNED = s }

// ── license-activation additions ───────────────────────────────────────
export type LicenseVerifyDeps = { store: LicenseStore; fingerprint: () => string; verifyKeyPem: string }
export type LicenseStatus = { activated: boolean; mode: 'active' | 'trial' | 'readonly'; fingerprint: string; expiresAt: number | null }
let LICENSE: LicenseVerifyDeps | null = null
export function __setLicenseDeps(d: LicenseVerifyDeps | null): void { LICENSE = d } // wired once at app startup
function lic(): LicenseVerifyDeps {
  if (!LICENSE) throw new Error('license deps not wired')
  return LICENSE
}

// A money write is allowed when a valid license is installed, OR the trial is still active (not expired
// and the clock hasn't been rolled back). This is the Main-side backstop for the renderer's read-only
// UX — a renderer bug (or any IPC caller) must not be able to book money into an expired trial.
export function assertWritable(db: Ctx['db']): void {
  if (LICENSE) {
    try {
      const stored = LICENSE.store.read()
      if (stored && verifyLicense(stored, LICENSE.fingerprint(), LICENSE.verifyKeyPem, now()).valid) return
    } catch { /* deps mid-wiring — fall through to the trial check */ }
  }
  if (trialState(db, now(), SIGNED).readOnly) throw appError('FORBIDDEN', 'license.readOnly')
}

// ── IO deps seam (QR generator + OS file picker) ───────────────────────
// A separate seam from LicenseVerifyDeps so every existing license test stays untouched. The real
// Electron/bwip-js implementations are wired once at startup; tests inject their own.
export type LicenseIoDeps = {
  toSvg: (opts: { bcid: string; text: string; scale: number }) => string
  pickLicenseFile: () => Promise<string | null>
}
let LICENSE_IO: LicenseIoDeps | null = null
export function __setLicenseIoDeps(d: LicenseIoDeps): void { LICENSE_IO = d } // wired once at app startup
function licIo(): LicenseIoDeps {
  if (!LICENSE_IO) throw new Error('license io deps not wired')
  return LICENSE_IO
}

export function formatDeviceCode(fp: string): string {
  return `${fp.slice(0, 6)}-${fp.slice(6, 12)}-${fp.slice(12, 18)}`.toUpperCase()
}

export const licenseRouter = router({
  // existing trial-state procedure (unchanged):
  trialState: publicProcedure.query(({ ctx }) => {
    const t = now()
    recordFirstRun(ctx.db, t, SIGNED)
    return trialState(ctx.db, t, SIGNED)
  }),
  // license-activation additions on the SAME router:
  deviceCode: publicProcedure.query(() => {
    return { code: formatDeviceCode(lic().fingerprint()) }
  }),
  deviceQr: publicProcedure.query(() => {
    const code = formatDeviceCode(lic().fingerprint())
    return { svg: licIo().toSvg({ bcid: 'qrcode', text: code, scale: 3 }) }
  }),
  importLicenseFile: publicProcedure.mutation(async () => {
    const content = await licIo().pickLicenseFile()
    if (content === null) return { licenseFile: null }
    // Bound the payload BEFORE it can reach activate — a license JSON is ~1 KB; 64 KB is generous.
    if (content.length > 64 * 1024) throw appError('VALIDATION', 'license.malformed')
    return { licenseFile: content }
  }),
  status: publicProcedure.query(({ ctx }): LicenseStatus => {
    const d = lic()
    const fp = d.fingerprint()
    const t = now()
    const stored = d.store.read()
    if (stored) {
      const v = verifyLicense(stored, fp, d.verifyKeyPem, t)
      if (v.valid) return { activated: true, mode: 'active', fingerprint: fp, expiresAt: v.payload.expiresAt }
    }
    // DERIVE mode from the existing trialState (readOnly already folds in expired || clockRolledBack):
    const trial = trialState(ctx.db, t, SIGNED)
    return { activated: false, mode: trial.readOnly ? 'readonly' : 'trial', fingerprint: fp, expiresAt: null }
  }),
  activate: publicProcedure.input(z.object({ licenseFile: z.string().min(1) })).mutation(({ input }) => {
    const d = lic()
    let signed: SignedLicense
    try { signed = JSON.parse(input.licenseFile) } catch { throw appError('VALIDATION', 'license.malformed') }
    const v = verifyLicense(signed, d.fingerprint(), d.verifyKeyPem, now())
    if (!v.valid) {
      const key = v.reason === 'fingerprint' ? 'license.wrongDevice'
        : v.reason === 'expired' ? 'license.expired' : 'license.invalid'
      throw appError('VALIDATION', key)
    }
    d.store.write(signed)
    return { result: 'ok' as const }
  }),
})
