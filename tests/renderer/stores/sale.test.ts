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
