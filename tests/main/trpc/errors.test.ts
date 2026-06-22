import { it, expect } from 'vitest'
import { appError } from '../../../src/main/trpc/errors'
it('maps app code to a valid trpc code and keeps the envelope', () => {
  const e = appError('LOCKED', 'auth.locked')
  expect(e.code).toBe('UNAUTHORIZED')
  expect((e.cause as any).code).toBe('LOCKED')
  expect((e.cause as any).messageKey).toBe('auth.locked')
})
