import { it, expect } from 'vitest'
import { weightedAverage, toBaseUnits, baseUnitCost, valueDelta } from '../../../src/main/lib/cost'

it('computes the weighted average (the tea example)', () => {
  // 10 @ 3000 then 10 @ 3600 -> 3300
  expect(weightedAverage(10, 3000, 10, 3600)).toBe(3300)
})

it('rounds the weighted average half-up', () => {
  // (1*100 + 1*101)/2 = 100.5 -> 101
  expect(weightedAverage(1, 100, 1, 101)).toBe(101)
})

it('lets the incoming cost dominate when stock is zero or negative', () => {
  expect(weightedAverage(0, 9999, 5, 3600)).toBe(3600)
  expect(weightedAverage(-3, 9999, 5, 3600)).toBe(3600)
})

it('converts bulk to base units', () => {
  expect(toBaseUnits(2, 12, true)).toBe(24)
  expect(toBaseUnits(5, 12, false)).toBe(5)
  expect(toBaseUnits(5, null, false)).toBe(5)
})

it('computes base unit cost half-up and guards divide-by-zero', () => {
  expect(baseUnitCost(2400, 24)).toBe(100)
  expect(baseUnitCost(0, 0)).toBe(0)
})

it('computes a value delta (snapshot stable)', () => {
  expect(valueDelta(-3, 3300)).toBe(-9900)
  expect(valueDelta(5, 1200)).toBe(6000)
})
