// @vitest-environment jsdom
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

const { searchItems, mockClient } = vi.hoisted(() => {
  const noop = async () => {}
  const HITS = [
    { kind: 'item', itemId: 1, variantId: null, name: 'شاي العروسة', size: null, color: null, price: 4000, costAvg: 3000, qty: 12, barcode: '6221031' },
    { kind: 'variant', itemId: 2, variantId: 5, name: 'تيشيرت', size: 'L', color: 'أحمر', price: 12000, costAvg: 8000, qty: 3, barcode: null },
  ]
  const searchItems = vi.fn(async ({ q }: { q: string }) => (q.trim() === '' ? [] : q.includes('شاي') || q.includes('تيشيرت') ? HITS : []))
  return {
    searchItems,
    mockClient: {
      pos: {
        getDraft: { query: async () => null },
        searchItems: { query: searchItems },
        setDraft: { mutate: noop },
        saveSale: { mutate: noop },
        clearDraft: { mutate: noop },
      },
    },
  }
})

vi.mock('../../../src/renderer/lib/trpc', async (orig) => {
  const actual = (await orig()) as Record<string, unknown>
  return { ...actual, makeTrpcClient: () => mockClient }
})

import { useSaleStore } from '../../../src/renderer/stores/sale'
import { SaleScreen } from '../../../src/renderer/screens/sale/SaleScreen'

const PLACEHOLDER = 'ابحث باسم الصنف أو امسح الباركود…'

beforeEach(() => {
  searchItems.mockClear()
  useSaleStore.getState().clear()
})

it('shows a live results dropdown while typing, distinguishing variants by size/color', async () => {
  render(<SaleScreen />)
  fireEvent.change(screen.getByPlaceholderText(PLACEHOLDER), { target: { value: 'شاي' } })
  // both hits surface; the variant carries its size/color so it is distinguishable from siblings
  expect(await screen.findByText('شاي العروسة')).toBeTruthy()
  expect(screen.getByText(/L/)).toBeTruthy()
  expect(screen.getByText(/أحمر/)).toBeTruthy()
})

it('clicking a result adds exactly that line to the cart and clears the query', async () => {
  render(<SaleScreen />)
  const input = screen.getByPlaceholderText(PLACEHOLDER) as HTMLInputElement
  fireEvent.change(input, { target: { value: 'شاي' } })
  const row = await screen.findByText('شاي العروسة')
  fireEvent.click(row)
  await waitFor(() => expect(useSaleStore.getState().lines).toHaveLength(1))
  const line = useSaleStore.getState().lines[0]
  expect(line.itemId).toBe(1)
  expect(line.unitPrice).toBe(4000)
  expect(input.value).toBe('')
})

it('pressing Enter with no match shows "not found" and does NOT add a zero-price line', async () => {
  render(<SaleScreen />)
  const input = screen.getByPlaceholderText(PLACEHOLDER)
  fireEvent.change(input, { target: { value: 'حاجة مش موجودة' } })
  await waitFor(() => expect(searchItems).toHaveBeenCalled())
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(await screen.findByText(/مفيش صنف/)).toBeTruthy()
  expect(useSaleStore.getState().lines).toHaveLength(0)
})
