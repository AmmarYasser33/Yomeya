import { it, expect, describe } from 'vitest'
import { z, ZodError } from 'zod'
import { TRPCError, initTRPC } from '@trpc/server'
import { appError, isAppErrorShape } from '../../../src/main/trpc/errors'
import { toAppEnvelope } from '../../../src/main/trpc/trpc'

describe('appError', () => {
  it('maps VALIDATION to BAD_REQUEST', () => {
    const e = appError('VALIDATION', 'validation.failed')
    expect(e.code).toBe('BAD_REQUEST')
    expect((e.cause as any).code).toBe('VALIDATION')
    expect((e.cause as any).messageKey).toBe('validation.failed')
  })

  it('maps LOCKED to UNAUTHORIZED', () => {
    const e = appError('LOCKED', 'auth.locked')
    expect(e.code).toBe('UNAUTHORIZED')
    expect((e.cause as any).code).toBe('LOCKED')
    expect((e.cause as any).messageKey).toBe('auth.locked')
  })

  it('maps NOT_FOUND to NOT_FOUND', () => {
    const e = appError('NOT_FOUND', 'entity.notfound')
    expect(e.code).toBe('NOT_FOUND')
    expect((e.cause as any).code).toBe('NOT_FOUND')
    expect((e.cause as any).messageKey).toBe('entity.notfound')
  })

  it('maps CONFLICT to CONFLICT', () => {
    const e = appError('CONFLICT', 'state.conflict')
    expect(e.code).toBe('CONFLICT')
    expect((e.cause as any).code).toBe('CONFLICT')
    expect((e.cause as any).messageKey).toBe('state.conflict')
  })

  it('maps INTERNAL to INTERNAL_SERVER_ERROR', () => {
    const e = appError('INTERNAL', 'server.error')
    expect(e.code).toBe('INTERNAL_SERVER_ERROR')
    expect((e.cause as any).code).toBe('INTERNAL')
    expect((e.cause as any).messageKey).toBe('server.error')
  })

  it('maps FORBIDDEN to FORBIDDEN (read-only, NOT UNAUTHORIZED — must not read as a PIN lock)', () => {
    const e = appError('FORBIDDEN', 'license.readOnly')
    expect(e.code).toBe('FORBIDDEN')
    expect((e.cause as any).code).toBe('FORBIDDEN')
    expect((e.cause as any).messageKey).toBe('license.readOnly')
  })

  it('includes details in cause when provided', () => {
    const details = { field: 'email', reason: 'duplicate' }
    const e = appError('CONFLICT', 'state.conflict', details)
    expect((e.cause as any).details).toEqual(details)
  })

  it('omits details from cause when not provided', () => {
    const e = appError('VALIDATION', 'validation.failed')
    expect((e.cause as any).details).toBeUndefined()
  })
})

describe('error-envelope normalization (toAppEnvelope)', () => {
  it('passes an appError cause through unchanged', () => {
    const cause = appError('NOT_FOUND', 'entity.notfound', { id: 7 }).cause
    expect(isAppErrorShape(cause)).toBe(true)
    expect(toAppEnvelope(cause)).toBe(cause)
  })

  it('normalizes a raw ZodError into a VALIDATION envelope (never a raw ZodError)', () => {
    const schema = z.object({ pin: z.string() })
    const parsed = schema.safeParse({ pin: 123 })
    expect(parsed.success).toBe(false)
    const cause = parsed.success ? null : parsed.error
    expect(cause).toBeInstanceOf(ZodError)

    const app = toAppEnvelope(cause)
    expect(app.code).toBe('VALIDATION')
    expect(app.messageKey).toBe('common.invalidInput')
    expect(app.details).toEqual((cause as ZodError).flatten())
    expect(app).not.toBeInstanceOf(ZodError)
  })

  it('normalizes an unknown/non-envelope cause into a VALIDATION envelope with no details', () => {
    const app = toAppEnvelope(new Error('boom'))
    expect(app.code).toBe('VALIDATION')
    expect(app.messageKey).toBe('common.invalidInput')
    expect(app.details).toBeUndefined()
  })

  it('a procedure rejecting on zod input surfaces a VALIDATION envelope end-to-end', async () => {
    const local = initTRPC.create()
    const appRouter = local.router({
      echo: local.procedure.input(z.object({ pin: z.string() })).query(({ input }) => input.pin),
    })
    const caller = appRouter.createCaller({})

    let thrown: unknown
    try {
      // @ts-expect-error — deliberately wrong input type to trigger a zod failure
      await caller.echo({ pin: 123 })
    } catch (err) {
      thrown = err
    }
    expect(thrown).toBeInstanceOf(TRPCError)
    const cause = (thrown as TRPCError).cause
    expect(cause).toBeInstanceOf(ZodError)

    // What the production errorFormatter applies to error.cause:
    const app = toAppEnvelope(cause)
    expect(app.code).toBe('VALIDATION')
    expect(app).not.toBeInstanceOf(ZodError)
  })
})
