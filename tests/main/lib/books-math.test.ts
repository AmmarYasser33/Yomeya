import { describe, it, expect } from 'vitest'
import {
  splitMixedPayment,
  weightedAvg,
  toBaseUnit,
  reconstructAging,
  customerAgeDaysFrom,
} from '../../../src/main/lib/books-math'

describe('splitMixedPayment', () => {
  it('derives on_credit so paidCash + onCredit = total', () => {
    expect(splitMixedPayment(23500, 13500)).toEqual({ paidCash: 13500, onCredit: 10000 })
  })
  it('treats full cash as zero credit and full credit as zero cash', () => {
    expect(splitMixedPayment(5000, 5000)).toEqual({ paidCash: 5000, onCredit: 0 })
    expect(splitMixedPayment(5000, 0)).toEqual({ paidCash: 0, onCredit: 5000 })
  })
  it('rejects paidCash above total or below zero', () => {
    expect(() => splitMixedPayment(5000, 6000)).toThrow()
    expect(() => splitMixedPayment(5000, -1)).toThrow()
  })
})

describe('weightedAvg', () => {
  it('weights old and incoming, rounding half-up', () => {
    // (10*3000 + 10*3600)/20 = 3300
    expect(weightedAvg(10, 3000, 10, 3600)).toBe(3300)
  })
  it('rounds the half قرش up', () => {
    // (1*100 + 1*101)/2 = 100.5 -> 101
    expect(weightedAvg(1, 100, 1, 101)).toBe(101)
  })
  it('lets incoming cost win when old qty is zero or negative', () => {
    expect(weightedAvg(0, 9999, 5, 4000)).toBe(4000)
    expect(weightedAvg(-3, 9999, 5, 4000)).toBe(4000)
  })
})

describe('toBaseUnit', () => {
  it('converts a bulk line to base units before averaging', () => {
    // 2 cartons * 12 = 24 pieces, total 28800 قرش -> 1200 قرش/piece
    expect(toBaseUnit(2, 28800, 12)).toEqual({ qtyBase: 24, unitCostBase: 1200 })
  })
  it('passes base-unit lines through (factor null or 1)', () => {
    expect(toBaseUnit(10, 30000, null)).toEqual({ qtyBase: 10, unitCostBase: 3000 })
    expect(toBaseUnit(10, 30000, 1)).toEqual({ qtyBase: 10, unitCostBase: 3000 })
  })
  it('rounds unit cost half-up', () => {
    // 3 pieces, 1001 قرش -> 333.66.. -> 334
    expect(toBaseUnit(3, 1001, null).unitCostBase).toBe(334)
  })
})

describe('reconstructAging', () => {
  const D1 = Date.UTC(2026, 4, 1) // older
  const D2 = Date.UTC(2026, 4, 20) // newer
  it('clears the oldest fully and leaves the newer partly open after a partial collection', () => {
    // owed 32000 + 23000 = 55000, paid 40000 -> oldest fully gone, newer down to 15000
    const aging = reconstructAging(
      [{ id: 1, createdAt: D1, onCredit: 32000 }, { id: 2, createdAt: D2, onCredit: 23000 }],
      [{ amount: 40000 }],
    )
    expect(aging).toEqual([{ invoiceId: 2, createdAt: D2, outstanding: 15000 }])
  })
  it('keeps the oldest open when the collection only partly covers it', () => {
    const aging = reconstructAging(
      [{ id: 1, createdAt: D1, onCredit: 32000 }, { id: 2, createdAt: D2, onCredit: 23000 }],
      [{ amount: 10000 }],
    )
    expect(aging).toEqual([
      { invoiceId: 1, createdAt: D1, outstanding: 22000 },
      { invoiceId: 2, createdAt: D2, outstanding: 23000 },
    ])
  })
  it('treats a negative on_credit (credit return) as a negative charge that shrinks the lump', () => {
    // 32000 charge then a -5000 return -> 27000 owed, no payments
    const aging = reconstructAging(
      [{ id: 1, createdAt: D1, onCredit: 32000 }, { id: 2, createdAt: D2, onCredit: -5000 }],
      [],
    )
    // the return row carries no positive outstanding; only invoice 1 remains, reduced by the return
    expect(aging).toEqual([{ invoiceId: 1, createdAt: D1, outstanding: 27000 }])
  })
  it('returns nothing open once everything is paid', () => {
    expect(reconstructAging([{ id: 1, createdAt: D1, onCredit: 5000 }], [{ amount: 5000 }])).toEqual([])
    expect(reconstructAging([], [{ amount: 5000 }])).toEqual([])
  })
})

describe('customerAgeDaysFrom', () => {
  const D1 = Date.UTC(2026, 4, 1)
  it('ages from the oldest still-open invoice', () => {
    const nowMs = Date.UTC(2026, 5, 4) // 34 days after D1 (May has 31 days: 30 + 4)
    expect(customerAgeDaysFrom([{ createdAt: D1 }], nowMs)).toBe(34)
  })
  it('is zero when nothing is open', () => {
    expect(customerAgeDaysFrom([], Date.UTC(2026, 5, 4))).toBe(0)
  })
})
