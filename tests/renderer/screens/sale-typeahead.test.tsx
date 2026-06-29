// @vitest-environment jsdom
// "Type anywhere → search": on the sale screen, pressing a letter while nothing is focused jumps
// into the search box and seeds the query — the behaviour the product plan promises but that was
// never wired for manual typing. Letters only, so a numeric-barcode scan never steals focus; and
// the scanner handler stands down when the box is focused, so a scan can never double-add.
import { render, screen, act, waitFor, fireEvent } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

const { searchItems, mockClient } = vi.hoisted(() => {
  const noop = async () => {}
  const HIT = {
    kind: 'item', itemId: 1, variantId: null, name: 'شاي العروسة',
    size: null, color: null, price: 4000, costAvg: 3000, qty: 12, barcode: '6221031',
  }
  const searchItems = vi.fn(async ({ q }: { q: string }) => (q.trim() === '' ? [] : [HIT]))
  return {
    searchItems,
    mockClient: {
      pos: {
        getDraft: { query: async () => null },
        quickItems: { query: async () => [] },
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

const press = (key: string) => act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key })) })
const scan = (code: string) => act(() => {
  for (const ch of code) window.dispatchEvent(new KeyboardEvent('keydown', { key: ch }))
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
})
const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 0)) })

beforeEach(() => {
  searchItems.mockClear()
  useSaleStore.getState().clear()
  ;(document.activeElement as HTMLElement | null)?.blur?.()
})

it('pressing a letter while nothing is focused jumps focus into the search box and seeds the query', () => {
  render(<SaleScreen />)
  const input = screen.getByPlaceholderText(PLACEHOLDER) as HTMLInputElement
  expect(document.activeElement).not.toBe(input)
  press('ش')
  expect(document.activeElement).toBe(input)
  expect(input.value).toBe('ش')
})

it('pressing a digit does NOT hijack focus — the numeric-barcode scanner path stays intact', () => {
  render(<SaleScreen />)
  const input = screen.getByPlaceholderText(PLACEHOLDER) as HTMLInputElement
  press('5')
  expect(document.activeElement).not.toBe(input)
  expect(input.value).toBe('')
})

it('does not hijack when a field already has focus (no double handling of the keystroke)', () => {
  render(<SaleScreen />)
  const input = screen.getByPlaceholderText(PLACEHOLDER) as HTMLInputElement
  input.focus()
  press('ش')
  // the global grab bailed because a field owns focus; the focused input handles native typing itself
  expect(input.value).toBe('')
})

it('a scanned burst still adds the item when the search box is NOT focused (scanner path intact)', async () => {
  render(<SaleScreen />)
  scan('6221031')
  await waitFor(() => expect(useSaleStore.getState().lines).toHaveLength(1))
})

it('a scanned burst is ignored by the wedge while the search box is focused (prevents double-add)', async () => {
  render(<SaleScreen />)
  const input = screen.getByPlaceholderText(PLACEHOLDER) as HTMLInputElement
  input.focus()
  expect(document.activeElement).toBe(input)
  scan('6221031')
  await flush()
  expect(useSaleStore.getState().lines).toHaveLength(0)
})

// Because "type anywhere" makes search-box focus the default cashier state, the natural Escape gestures
// must NOT reach the global cancel-sale shortcut and silently wipe the in-progress cart.
it('Escape that dismisses the search dropdown closes it but preserves the cart', async () => {
  useSaleStore.getState().addLine({ description: 'سلعة', qty: 1, unitPrice: 1000 })
  render(<SaleScreen />)
  const input = screen.getByPlaceholderText(PLACEHOLDER) as HTMLInputElement
  fireEvent.change(input, { target: { value: 'شاي' } })
  await screen.findByText('شاي العروسة')
  fireEvent.keyDown(input, { key: 'Escape' })
  expect(screen.queryByText('شاي العروسة')).toBeNull() // dropdown closed
  expect(useSaleStore.getState().lines).toHaveLength(1) // cart NOT wiped
})

it('Escape while the empty search box is focused does not wipe the cart', () => {
  useSaleStore.getState().addLine({ description: 'سلعة', qty: 1, unitPrice: 1000 })
  render(<SaleScreen />)
  const input = screen.getByPlaceholderText(PLACEHOLDER) as HTMLInputElement
  input.focus()
  fireEvent.keyDown(input, { key: 'Escape' })
  expect(useSaleStore.getState().lines).toHaveLength(1)
})

it('pressing "-" while the search box is focused does not change the active line quantity', () => {
  useSaleStore.getState().addLine({ description: 'سلعة', qty: 3, unitPrice: 1000 })
  render(<SaleScreen />)
  const input = screen.getByPlaceholderText(PLACEHOLDER) as HTMLInputElement
  input.focus()
  press('-')
  expect(useSaleStore.getState().lines[0].qty).toBe(3)
})

it('does not grab focus while the payment modal is open', () => {
  useSaleStore.getState().addLine({ description: 'سلعة', qty: 1, unitPrice: 1000 })
  render(<SaleScreen />)
  const input = screen.getByPlaceholderText(PLACEHOLDER) as HTMLInputElement
  press('F2') // open the payment modal (lines present)
  ;(document.activeElement as HTMLElement | null)?.blur?.()
  press('ش')
  expect(document.activeElement).not.toBe(input)
})

it('Ctrl+letter and Meta+letter do not grab focus (clipboard shortcuts stay intact)', () => {
  render(<SaleScreen />)
  const input = screen.getByPlaceholderText(PLACEHOLDER) as HTMLInputElement
  act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ش', ctrlKey: true })) })
  expect(document.activeElement).not.toBe(input)
  act(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ش', metaKey: true })) })
  expect(document.activeElement).not.toBe(input)
})
