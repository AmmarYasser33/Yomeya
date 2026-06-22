import { it, expect, describe } from 'vitest'
import { appError } from '../../../src/main/trpc/errors'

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
