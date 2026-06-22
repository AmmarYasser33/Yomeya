import { it, expect } from 'vitest'
import { normalizeArabic } from '../../../src/main/lib/arabic-normalize'
it('unifies alef/ta-marbuta/alef-maqsura and strips tashkeel', () => {
  expect(normalizeArabic('أحمَد')).toBe('احمد')
  expect(normalizeArabic('عبايّة')).toBe('عبايه')
  expect(normalizeArabic('مصطفى')).toBe('مصطفي')
})
