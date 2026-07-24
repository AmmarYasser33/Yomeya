// @vitest-environment jsdom
// tests/renderer/screens/purchase-line-grid.test.tsx
import { render, screen, fireEvent } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

const state = vi.hoisted(() => ({
  hits: [
    { kind: 'item', itemId: 5, variantId: null, name: 'سكر', size: null, color: null, price: 0, costAvg: 0, qty: 0, barcode: null },
    { kind: 'item', itemId: 6, variantId: null, name: 'سكر بني', size: null, color: null, price: 0, costAvg: 0, qty: 0, barcode: null },
  ],
}))

vi.mock('../../../src/renderer/lib/trpc', () => ({
  trpc: {
    pos: {
      searchItems: {
        useQuery: (input: { q: string }) => ({ data: input.q.trim().length > 0 ? state.hits : [] }),
      },
    },
  },
}))

import { PurchaseLineGrid } from '../../../src/renderer/screens/suppliers/PurchaseLineGrid'
import { useSuppliersStore } from '../../../src/renderer/stores/suppliers'

beforeEach(() => useSuppliersStore.getState().reset())

// The real bug: clicking the found item only stages it; the sole commit path was Enter-in-the-price
// field (undiscoverable), so no line was ever added and savePurchase stayed disabled.
it('adds a purchase line via a visible add button (no hidden Enter gesture required)', () => {
  render(<PurchaseLineGrid />)
  fireEvent.change(screen.getByLabelText('الصنف'), { target: { value: 'سكر' } })
  fireEvent.click(screen.getByRole('button', { name: 'سكر' })) // pick the found item
  fireEvent.change(screen.getByLabelText('الكمية'), { target: { value: '3' } })
  fireEvent.change(screen.getByLabelText('سعر الوحدة'), { target: { value: '90' } })
  fireEvent.click(screen.getByRole('button', { name: 'ضيف الصنف' }))

  const lines = useSuppliersStore.getState().lines
  expect(lines).toHaveLength(1)
  expect(lines[0].itemId).toBe(5)
  expect(lines[0].variantId).toBeNull()
  expect(lines[0].qty).toBe(3)
  expect(lines[0].lineTotal).toBe(27000) // unit price 90.00 ج.م × qty 3 → 270.00 ج.م line total
})

it('the add button is disabled until an item is picked and qty/price are both valid', () => {
  render(<PurchaseLineGrid />)
  const addBtn = () => screen.getByRole('button', { name: 'ضيف الصنف' }) as HTMLButtonElement
  expect(addBtn().disabled).toBe(true) // nothing picked yet

  fireEvent.change(screen.getByLabelText('الصنف'), { target: { value: 'سكر' } })
  fireEvent.click(screen.getByRole('button', { name: 'سكر' }))
  expect(addBtn().disabled).toBe(true) // picked, but no qty/price

  fireEvent.change(screen.getByLabelText('الكمية'), { target: { value: '3' } })
  fireEvent.change(screen.getByLabelText('سعر الوحدة'), { target: { value: '90' } })
  expect(addBtn().disabled).toBe(false) // ready to add
})

it('Enter on the search box selects the highlighted (first) result — no click needed', () => {
  render(<PurchaseLineGrid />)
  const search = screen.getByLabelText('الصنف')
  fireEvent.change(search, { target: { value: 'سكر' } })
  fireEvent.keyDown(search, { key: 'Enter' })
  fireEvent.change(screen.getByLabelText('الكمية'), { target: { value: '2' } })
  fireEvent.change(screen.getByLabelText('سعر الوحدة'), { target: { value: '10' } })
  fireEvent.click(screen.getByRole('button', { name: 'ضيف الصنف' }))

  const lines = useSuppliersStore.getState().lines
  expect(lines).toHaveLength(1)
  expect(lines[0].itemId).toBe(5) // the first (highlighted) result
})

it('retyping the search after a pick disables add until a fresh pick (no stale mis-commit)', () => {
  render(<PurchaseLineGrid />)
  const search = screen.getByLabelText('الصنف')
  const addBtn = () => screen.getByRole('button', { name: 'ضيف الصنف' }) as HTMLButtonElement
  fireEvent.change(search, { target: { value: 'سكر' } })
  fireEvent.click(screen.getByRole('button', { name: 'سكر' })) // stage the first item
  fireEvent.change(screen.getByLabelText('الكمية'), { target: { value: '2' } })
  fireEvent.change(screen.getByLabelText('سعر الوحدة'), { target: { value: '10' } })
  expect(addBtn().disabled).toBe(false) // staged item matches the box

  fireEvent.change(search, { target: { value: 'زيت' } }) // retype something else, do NOT re-pick
  expect(addBtn().disabled).toBe(true) // stale pick no longer matches the query → cannot commit
})

it('ArrowDown then Enter selects the second result (keyboard navigation)', () => {
  render(<PurchaseLineGrid />)
  const search = screen.getByLabelText('الصنف')
  fireEvent.change(search, { target: { value: 'سكر' } })
  fireEvent.keyDown(search, { key: 'ArrowDown' }) // move highlight to the second result
  fireEvent.keyDown(search, { key: 'Enter' })
  fireEvent.change(screen.getByLabelText('الكمية'), { target: { value: '2' } })
  fireEvent.change(screen.getByLabelText('سعر الوحدة'), { target: { value: '10' } })
  fireEvent.click(screen.getByRole('button', { name: 'ضيف الصنف' }))

  const lines = useSuppliersStore.getState().lines
  expect(lines).toHaveLength(1)
  expect(lines[0].itemId).toBe(6) // reached via ArrowDown, selected via Enter
})
