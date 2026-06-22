import { it, expect } from 'vitest'
import { formatMoney, parseMoney, roundHalfUp } from '../../../src/main/lib/money'

it('formats قرش to latin grouped EGP', () => {
  expect(formatMoney(123450)).toBe('1,234.50 ج.م')
  expect(formatMoney(123450, { currency: false })).toBe('1,234.50')
})
it('parses decimals to قرش with integer math only', () => {
  expect(parseMoney('1,234.50')).toBe(123450)
  expect(parseMoney('12.35')).toBe(1235)
  expect(parseMoney('12.3')).toBe(1230)
  expect(parseMoney('12')).toBe(1200)
})
it('rounds rationals half up', () => { expect(roundHalfUp(1234.5)).toBe(1235); expect(roundHalfUp(1234.49)).toBe(1234) })
