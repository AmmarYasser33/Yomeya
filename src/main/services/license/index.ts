// src/main/services/license/index.ts
import { z } from 'zod'
import { router, publicProcedure } from '../../trpc/trpc'
import { appError } from '../../trpc/errors'
import { trialState, recordFirstRun, type SignedStore } from './trial'
import { now } from '../../lib/time'
import { verifyLicense, type SignedLicense } from './verify'
import type { LicenseStore } from './store'

// ── existing trial-state seam (unchanged) ──────────────────────────────
// In production this seam is backed by Electron safeStorage; tests inject their own.
const memSigned: Record<string, string> = {}
let SIGNED: SignedStore = { get: (k) => memSigned[k] ?? null, set: (k, v) => { memSigned[k] = v } }
export function __setSignedStore(s: SignedStore): void { SIGNED = s }

// ── license-activation additions ───────────────────────────────────────
export type LicenseVerifyDeps = { store: LicenseStore; fingerprint: () => string; verifyKeyPem: string }
export type LicenseStatus = { activated: boolean; mode: 'active' | 'trial' | 'readonly'; fingerprint: string; expiresAt: number | null }
let LICENSE: LicenseVerifyDeps | null = null
export function __setLicenseDeps(d: LicenseVerifyDeps): void { LICENSE = d } // wired once at app startup
function lic(): LicenseVerifyDeps {
  if (!LICENSE) throw new Error('license deps not wired')
  return LICENSE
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
    const fp = lic().fingerprint()
    return { code: `${fp.slice(0, 6)}-${fp.slice(6, 12)}-${fp.slice(12, 18)}`.toUpperCase() }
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
