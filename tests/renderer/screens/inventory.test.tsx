// @vitest-environment jsdom
// tests/renderer/screens/inventory.test.tsx
import { it, expect } from 'vitest'
import { stockBadgeTone } from '../../../src/renderer/screens/inventory/InventoryScreen'

it('maps a stock count to a semantic badge tone', () => {
  expect(stockBadgeTone(-1, 5)).toBe('danger')   // negative
  expect(stockBadgeTone(0, 5)).toBe('danger')    // out
  expect(stockBadgeTone(3, 5)).toBe('warn')      // low (<= reorder)
  expect(stockBadgeTone(10, 5)).toBe('success')  // in stock
})
