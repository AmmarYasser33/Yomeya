import { initTRPC } from '@trpc/server'
import superjson from 'superjson'
import { ZodError } from 'zod'
import type { Ctx } from './context'
import { appError, isAppErrorShape, type AppErrorShape } from './errors'
import { isPinConfigured } from '../lib/pin'
import { validateToken } from '../auth/tokens'

export function toAppEnvelope(cause: unknown): AppErrorShape {
  if (isAppErrorShape(cause)) return cause
  return {
    code: 'VALIDATION',
    messageKey: 'common.invalidInput',
    details: cause instanceof ZodError ? cause.flatten() : undefined,
  }
}

const t = initTRPC.context<Ctx>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return { ...shape, data: { ...shape.data, app: toAppEnvelope(error.cause) } }
  },
})

export const router = t.router
export const publicProcedure = t.procedure
export const protectedProcedure = publicProcedure.use(({ ctx, next }) => {
  if (isPinConfigured(ctx.db) && !validateToken(ctx.token)) {
    throw appError('LOCKED', 'auth.locked')
  }
  return next()
})
