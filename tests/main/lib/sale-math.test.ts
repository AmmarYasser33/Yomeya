import { it, expect } from 'vitest'
import {
  lineSubtotal, invoiceSubtotal, discountAmount, distributeDiscount, provisionalCost,
} from '../../../src/main/lib/sale-math'

it('computes line and invoice subtotals in piastres', () => {
  expect(lineSubtotal(2, 4000)).toBe(8000)
  expect(invoiceSubtotal([{ qty: 2, unitPrice: 4000 }, { qty: 1, unitPrice: 13500 }])).toBe(21500)
})

it('computes a fixed-amount discount clamped to subtotal', () => {
  expect(discountAmount(21500, 'amount', 500)).toBe(500)
  expect(discountAmount(21500, 'amount', 99999)).toBe(21500)
  expect(discountAmount(21500, 'amount', -10)).toBe(0)
})

it('computes a percent discount with half-up rounding', () => {
  // 7% of 21500 = 1505 exactly
  expect(discountAmount(21500, 'percent', 7)).toBe(1505)
  // 33% of 100 = 33 (33.0), 33% of 101 = 33.33 -> 33
  expect(discountAmount(101, 'percent', 33)).toBe(33)
  // half-up: 50% of 101 = 50.5 -> 51
  expect(discountAmount(101, 'percent', 50)).toBe(51)
})

it('distributes a discount pro-rata with largest-remainder so parts sum exactly', () => {
  // three lines 100/100/100, discount 10 -> 3.33 each, remainder 1 to the largest (first by value then index)
  const parts = distributeDiscount([100, 100, 100], 10)
  expect(parts.reduce((a, b) => a + b, 0)).toBe(10)
  expect(parts).toEqual([4, 3, 3])
})

it('distributes proportionally when line values differ', () => {
  // lines 8000 / 13500, subtotal 21500, discount 500
  // raw: 8000/21500*500=186.0  13500/21500*500=313.95 -> floors 186 + 313 = 499, remainder 1 to largest line (13500)
  const parts = distributeDiscount([8000, 13500], 500)
  expect(parts.reduce((a, b) => a + b, 0)).toBe(500)
  expect(parts).toEqual([186, 314])
})

it('handles a zero discount and zero subtotal safely', () => {
  expect(distributeDiscount([100, 200], 0)).toEqual([0, 0])
  expect(distributeDiscount([0, 0], 0)).toEqual([0, 0])
})

it('flags a provisional cost only when stock was non-positive at snapshot time', () => {
  expect(provisionalCost(0)).toBe(true)
  expect(provisionalCost(-3)).toBe(true)
  expect(provisionalCost(5)).toBe(false)
})
