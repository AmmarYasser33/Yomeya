// src/main/services/license/index.ts
import { router, publicProcedure } from '../../trpc/trpc'
import { trialState, recordFirstRun, type SignedStore } from './trial'
import { now } from '../../lib/time'

// In production this seam is backed by Electron safeStorage; tests inject their own.
const memSigned: Record<string, string> = {}
let SIGNED: SignedStore = { get: (k) => memSigned[k] ?? null, set: (k, v) => { memSigned[k] = v } }
export function __setSignedStore(s: SignedStore): void { SIGNED = s }

export const licenseRouter = router({
  trialState: publicProcedure.query(({ ctx }) => {
    const t = now()
    recordFirstRun(ctx.db, t, SIGNED)
    return trialState(ctx.db, t, SIGNED)
  }),
})
