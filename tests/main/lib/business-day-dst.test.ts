// tests/main/lib/business-day-dst.test.ts
import { it, expect } from 'vitest'
import { businessDate } from '../../../src/main/lib/time'

// The calendar-day boundary must take its offset from the Africa/Cairo zone DB, not a hardcoded one.
// Deep-summer and deep-winter instants prove EEST (UTC+3) vs EET (UTC+2) without depending on the
// exact spring/fall transition date.

it('uses the Cairo summer offset (UTC+3) at the midnight boundary', () => {
  // 2026-07-15 21:30 UTC = 00:30 Cairo Jul 16 (EEST) → Jul 16, not Jul 15
  expect(businessDate(Date.UTC(2026, 6, 15, 21, 30))).toBe('2026-07-16')
})

it('uses the Cairo winter offset (UTC+2) at the midnight boundary', () => {
  // 2026-01-15 21:30 UTC = 23:30 Cairo Jan 15 (EET) → still Jan 15
  expect(businessDate(Date.UTC(2026, 0, 15, 21, 30))).toBe('2026-01-15')
})
