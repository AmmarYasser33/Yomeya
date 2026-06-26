import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { router, publicProcedure, protectedProcedure } from '../trpc/trpc'
import { appError } from '../trpc/errors'
import { settings } from '../db/schema'
import { hashPin, verifyPin, isLockedOut, registerAttempt } from '../lib/pin'
import { issueToken, setActiveToken, clearActiveSession } from '../auth/tokens'
import type { Ctx } from '../trpc/context'

export interface Shop {
  name: string
  phone?: string
  address?: string
  taxId?: string
  commercialReg?: string
}

const shopInput = z.object({
  name: z.string(),
  address: z.string().optional(),
  phone: z.string().optional(),
  taxId: z.string().optional(),
  commercialReg: z.string().optional(),
})

const pinInput = z.object({ pin: z.string() })

function readSetting(db: Ctx['db'], key: string): string | null {
  const row = db.select().from(settings).where(eq(settings.key, key)).get()
  return row?.value ?? null
}

function writeSetting(db: Ctx['db'], key: string, value: string): void {
  db.insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } })
    .run()
}

export const settingsRouter = router({
  getShop: publicProcedure.query(({ ctx }): Shop => {
    const raw = readSetting(ctx.db, 'shop')
    if (raw === null || raw === '') return { name: '' }
    const parsed = JSON.parse(raw) as Partial<Shop>
    return {
      name: parsed.name ?? '',
      phone: parsed.phone,
      address: parsed.address,
      taxId: parsed.taxId,
      commercialReg: parsed.commercialReg,
    }
  }),

  setShop: protectedProcedure.input(shopInput).mutation(({ ctx, input }) => {
    const shop: Shop = {
      name: input.name,
      phone: input.phone,
      address: input.address,
      taxId: input.taxId,
      commercialReg: input.commercialReg,
    }
    writeSetting(ctx.db, 'shop', JSON.stringify(shop))
  }),

  unlock: publicProcedure.input(pinInput).mutation(({ ctx, input }): { token: string } => {
    const stored = readSetting(ctx.db, 'pin')
    if (isLockedOut() || stored === null || stored === '' || !verifyPin(input.pin, stored)) {
      registerAttempt(false)
      throw appError('LOCKED', 'auth.locked')
    }
    registerAttempt(true)
    const token = issueToken()
    setActiveToken(token)
    return { token }
  }),

  setPin: protectedProcedure.input(pinInput).mutation(({ ctx, input }) => {
    writeSetting(ctx.db, 'pin', hashPin(input.pin))
  }),

  // Public: revokes the active session so the books re-lock. Locking must never require a token —
  // the renderer flipping its own state is cosmetic; only this clears the Main-side session.
  lock: publicProcedure.mutation(() => {
    clearActiveSession()
  }),
})
