// tests/main/lib/business-day-dst.test.ts
import { it, expect } from 'vitest'
import { businessDate } from '../../../src/main/lib/time'

it('attributes a pre-6am instant on a DST-transition night to the previous day', () => {
  // Egypt reinstated DST; the last-Thursday-of-April spring-forward is a representative case.
  // 2026-04-24 02:30 UTC ~ 04:30/05:30 Cairo (pre-6am either way) -> previous day 2026-04-23.
  expect(businessDate(Date.UTC(2026, 3, 24, 2, 30))).toBe('2026-04-23')
  // 2026-04-24 05:00 UTC ~ 07:00/08:00 Cairo (post-6am) -> same day 2026-04-24.
  expect(businessDate(Date.UTC(2026, 3, 24, 5, 0))).toBe('2026-04-24')
})
