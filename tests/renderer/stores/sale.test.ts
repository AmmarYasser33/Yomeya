import { it, expect, beforeEach } from 'vitest'
import { useSaleStore } from '../../../src/renderer/stores/sale'

beforeEach(() => useSaleStore.getState().clear())

it('adjustQty changes a specific line regardless of the active row, removing it at zero', () => {
  const s = useSaleStore.getState()
  s.addLine({ description: 'أ', qty: 1, unitPrice: 100 })
  s.addLine({ description: 'ب', qty: 1, unitPrice: 200 }) // active is now line 1
  useSaleStore.getState().adjustQty(0, 2) // adjust the FIRST line, not the active one
  expect(useSaleStore.getState().lines[0].qty).toBe(3)
  useSaleStore.getState().adjustQty(0, -3) // below 1 → line removed
  expect(useSaleStore.getState().lines.map((l) => l.description)).toEqual(['ب'])
})

it('adjustQty ignores an out-of-range index', () => {
  useSaleStore.getState().addLine({ description: 'أ', qty: 1, unitPrice: 100 })
  useSaleStore.getState().adjustQty(5, 1)
  expect(useSaleStore.getState().lines[0].qty).toBe(1)
})

it('bumpQty still adjusts the active row', () => {
  useSaleStore.getState().addLine({ description: 'أ', qty: 1, unitPrice: 100 }) // active index 0
  useSaleStore.getState().bumpQty(1)
  expect(useSaleStore.getState().lines[0].qty).toBe(2)
})

it('adding the same item again bumps its quantity instead of duplicating the line', () => {
  const s = useSaleStore.getState()
  s.addLine({ itemId: 5, description: 'شاي', qty: 1, unitPrice: 4000 })
  s.addLine({ itemId: 5, description: 'شاي', qty: 1, unitPrice: 4000 })
  const lines = useSaleStore.getState().lines
  expect(lines).toHaveLength(1)
  expect(lines[0].qty).toBe(2)
  expect(useSaleStore.getState().activeIndex).toBe(0) // the merged line becomes active
})

it('adding the same variant again bumps its quantity (by the incoming amount)', () => {
  const s = useSaleStore.getState()
  s.addLine({ itemId: 5, variantId: 9, description: 'تيشيرت L', qty: 1, unitPrice: 12000 })
  s.addLine({ itemId: 5, variantId: 9, description: 'تيشيرت L', qty: 2, unitPrice: 12000 })
  const lines = useSaleStore.getState().lines
  expect(lines).toHaveLength(1)
  expect(lines[0].qty).toBe(3)
})

it('different items, and a simple item vs a variant, stay separate lines', () => {
  const s = useSaleStore.getState()
  s.addLine({ itemId: 5, qty: 1, unitPrice: 100 })
  s.addLine({ itemId: 6, qty: 1, unitPrice: 200 })               // different item
  s.addLine({ itemId: 5, variantId: 9, qty: 1, unitPrice: 100 }) // a variant ≠ the simple item 5
  expect(useSaleStore.getState().lines).toHaveLength(3)
})

it('quick-sale (description-only) lines stay distinct — each is an ad-hoc entry', () => {
  const s = useSaleStore.getState()
  s.addLine({ description: 'بيع سريع', qty: 1, unitPrice: 0 })
  s.addLine({ description: 'بيع سريع', qty: 1, unitPrice: 0 })
  expect(useSaleStore.getState().lines).toHaveLength(2)
})

it('setPrice updates the unit price of a specific line', () => {
  const s = useSaleStore.getState()
  s.addLine({ description: 'شاي', qty: 1, unitPrice: 4000 })
  s.setPrice(0, 2500)
  expect(useSaleStore.getState().lines[0].unitPrice).toBe(2500)
})

it('setPrice ignores an out-of-range index', () => {
  const s = useSaleStore.getState()
  s.addLine({ description: 'شاي', qty: 1, unitPrice: 4000 })
  s.setPrice(9, 1)
  expect(useSaleStore.getState().lines[0].unitPrice).toBe(4000)
})

it('setPrice rejects a negative price', () => {
  const s = useSaleStore.getState()
  s.addLine({ description: 'شاي', qty: 1, unitPrice: 4000 })
  s.setPrice(0, -5)
  expect(useSaleStore.getState().lines[0].unitPrice).toBe(4000)
})

it('setPrice rejects a non-integer price', () => {
  const s = useSaleStore.getState()
  s.addLine({ description: 'شاي', qty: 1, unitPrice: 4000 })
  s.setPrice(0, 1.5)
  expect(useSaleStore.getState().lines[0].unitPrice).toBe(4000)
})
