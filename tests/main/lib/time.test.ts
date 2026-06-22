import { it, expect } from 'vitest'
import { businessDate } from '../../../src/main/lib/time'
it('attributes pre-6am Cairo to the previous day', () => {
  expect(businessDate(Date.UTC(2026, 5, 20, 22, 30))).toBe('2026-06-20') // 01:30 Cairo (EEST)
})
it('attributes post-6am Cairo to the same day', () => {
  expect(businessDate(Date.UTC(2026, 5, 21, 4, 0))).toBe('2026-06-21') // 07:00 Cairo
})
it('attributes pre-6am Cairo (EET, winter) to the previous day', () => {
  // 2026-01-15 00:30 UTC = 02:30 Cairo (EET = UTC+2), hour < 6 → previous day
  expect(businessDate(Date.UTC(2026, 0, 15, 0, 30))).toBe('2026-01-14')
})
