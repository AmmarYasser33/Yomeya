import { it, expect, beforeEach, vi } from 'vitest'
import {
  issueToken,
  validateToken,
  revokeToken,
  setActiveToken,
  getActiveToken,
  clearActiveSession,
  __resetTokens,
} from '../../../src/main/auth/tokens'

beforeEach(() => __resetTokens())

it('validates a live token and rejects unknown/expired/null', () => {
  const tk = issueToken(1000)
  expect(validateToken(tk)).toBe(true)
  expect(validateToken('nope')).toBe(false)
  expect(validateToken(null)).toBe(false)
  revokeToken(tk); expect(validateToken(tk)).toBe(false)
})

it('clearActiveSession revokes the active token and clears the pointer', () => {
  const tk = issueToken(1000)
  setActiveToken(tk)
  expect(getActiveToken()).toBe(tk)
  clearActiveSession()
  expect(getActiveToken()).toBeNull()
  expect(validateToken(tk)).toBe(false) // fully revoked, not just de-pointed
})

it('rejects an expired token', () => {
  vi.useFakeTimers()
  try {
    const tk = issueToken(1000)
    expect(validateToken(tk)).toBe(true)
    vi.advanceTimersByTime(1001)
    expect(validateToken(tk)).toBe(false)
  } finally {
    vi.useRealTimers()
  }
})
