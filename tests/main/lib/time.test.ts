import { it, expect } from 'vitest'
import { businessDate } from '../../../src/main/lib/time'
it('attributes pre-6am Cairo to the previous day', () => {
  expect(businessDate(Date.UTC(2026, 5, 20, 22, 30))).toBe('2026-06-20') // 01:30 Cairo (EEST)
})
it('attributes post-6am Cairo to the same day', () => {
  expect(businessDate(Date.UTC(2026, 5, 21, 4, 0))).toBe('2026-06-21') // 07:00 Cairo
})
