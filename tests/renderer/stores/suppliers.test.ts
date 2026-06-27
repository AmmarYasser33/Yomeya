// tests/renderer/stores/suppliers.test.ts
import { it, expect, beforeEach } from 'vitest'
import { useSuppliersStore, toPurchaseLine } from '../../../src/renderer/stores/suppliers'

beforeEach(() => useSuppliersStore.getState().reset())

it('a draft purchase line preserves its variantId (a variant is not collapsed to its parent item)', () => {
  useSuppliersStore.getState().addLine({ key: 'v-1', itemId: null, variantId: 7, name: 'تيشيرت L أحمر', qty: 3, lineTotal: 30000 })
  const l = useSuppliersStore.getState().lines[0]
  expect(l.variantId).toBe(7)
  expect(l.itemId).toBeNull()
})

it('toPurchaseLine sends variantId (not itemId) for a variant line — exactly one target', () => {
  expect(toPurchaseLine({ key: 'k', itemId: null, variantId: 7, name: 'x', qty: 3, lineTotal: 30000 }))
    .toEqual({ variantId: 7, qty: 3, lineTotal: 30000 })
})

it('toPurchaseLine sends itemId for a simple-item line', () => {
  expect(toPurchaseLine({ key: 'k', itemId: 4, variantId: null, name: 'x', qty: 2, lineTotal: 8000 }))
    .toEqual({ itemId: 4, qty: 2, lineTotal: 8000 })
})
