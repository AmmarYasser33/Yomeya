import { it, expect } from 'vitest'
import { appEnvelope, isLockedError, appErrorMessage } from '../../../src/renderer/lib/appError'
import { dict } from '../../../src/renderer/i18n/ar'

// The server packs a frozen { code, messageKey } envelope into the tRPC error shape's `data.app`
// (see main/trpc/trpc.ts errorFormatter). The client must read THAT, not the raw `err.message`
// (which is the untranslated messageKey, e.g. the literal "auth.locked" the user saw on screen).
const locked = { data: { app: { code: 'LOCKED', messageKey: 'auth.locked' } } }
const lockedViaShape = { shape: { data: { app: { code: 'LOCKED', messageKey: 'auth.locked' } } } }
const validation = { data: { app: { code: 'VALIDATION', messageKey: 'common.invalidInput' } } }

it('extracts the app error envelope from either data.app or shape.data.app', () => {
  expect(appEnvelope(locked)?.code).toBe('LOCKED')
  expect(appEnvelope(lockedViaShape)?.messageKey).toBe('auth.locked')
  expect(appEnvelope(new Error('boom'))).toBeNull()
  expect(appEnvelope(undefined)).toBeNull()
})

it('detects the LOCKED code', () => {
  expect(isLockedError(locked)).toBe(true)
  expect(isLockedError(lockedViaShape)).toBe(true)
  expect(isLockedError(validation)).toBe(false)
  expect(isLockedError(new Error('x'))).toBe(false)
})

it('translates a known messageKey to its Arabic string', () => {
  expect(appErrorMessage(locked)).toBe(dict.auth.locked)
})

it('falls back to the generic error for unknown keys or non-envelope errors', () => {
  expect(appErrorMessage({ data: { app: { code: 'INTERNAL', messageKey: 'no.such.key' } } })).toBe(dict.common.error)
  expect(appErrorMessage(new Error('x'))).toBe(dict.common.error)
})

// In the built app the custom data.app envelope is stripped in transport; the standard tRPC code
// (UNAUTHORIZED, used only for LOCKED here) and err.message (the messageKey) still survive.
it('detects LOCKED via the standard UNAUTHORIZED code when the envelope is stripped', () => {
  expect(isLockedError({ data: { code: 'UNAUTHORIZED' } })).toBe(true)
  expect(isLockedError({ shape: { data: { code: 'UNAUTHORIZED' } } })).toBe(true)
  expect(isLockedError({ data: { code: 'BAD_REQUEST' } })).toBe(false)
})

it('translates via err.message when the envelope is stripped', () => {
  expect(appErrorMessage({ message: 'auth.locked' })).toBe(dict.auth.locked)
})

// A booking attempt on a closed business day rejects with CONFLICT / close.dayLocked. The owner must
// see a clear Arabic line, not the generic "حصل خطأ".
it('translates the day-locked conflict to a specific message', () => {
  const dayLocked = { data: { app: { code: 'CONFLICT', messageKey: 'close.dayLocked' } } }
  expect(appErrorMessage(dayLocked)).toBe(dict.close.dayLocked)
  expect(appErrorMessage(dayLocked)).not.toBe(dict.common.error)
})
