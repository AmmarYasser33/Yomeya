import { it, expect } from 'vitest'
import { businessDate } from '../../../src/main/lib/time'

it('attributes a post-midnight Cairo instant to that calendar day (no 6am rollback)', () => {
  // 2026-06-20 22:30 UTC = 01:30 Cairo Jun 21 (EEST, UTC+3) → Jun 21 under the midnight boundary
  expect(businessDate(Date.UTC(2026, 5, 20, 22, 30))).toBe('2026-06-21')
})

it('attributes a daytime Cairo instant to the same calendar day', () => {
  // 2026-06-21 04:00 UTC = 07:00 Cairo → Jun 21
  expect(businessDate(Date.UTC(2026, 5, 21, 4, 0))).toBe('2026-06-21')
})

it('attributes a late-evening Cairo instant to that calendar day (not the next)', () => {
  // 2026-06-21 20:00 UTC = 23:00 Cairo Jun 21 → Jun 21
  expect(businessDate(Date.UTC(2026, 5, 21, 20, 0))).toBe('2026-06-21')
})

it('attributes a winter post-midnight Cairo instant to that calendar day', () => {
  // 2026-01-15 00:30 UTC = 02:30 Cairo (EET, UTC+2) → Jan 15 (was Jan 14 under the old 6am rule)
  expect(businessDate(Date.UTC(2026, 0, 15, 0, 30))).toBe('2026-01-15')
})
