import { it, expect, beforeEach, vi } from 'vitest'
import { issueToken, validateToken, revokeToken, __resetTokens } from '../../../src/main/auth/tokens'

beforeEach(() => __resetTokens())

it('validates a live token and rejects unknown/expired/null', () => {
  const tk = issueToken(1000)
  expect(validateToken(tk)).toBe(true)
  expect(validateToken('nope')).toBe(false)
  expect(validateToken(null)).toBe(false)
  revokeToken(tk); expect(validateToken(tk)).toBe(false)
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
