// @vitest-environment jsdom
// tests/renderer/screens/sale.test.tsx
import { render, screen, renderHook } from '@testing-library/react'
import { it, expect, vi } from 'vitest'
import { useSaleStore } from '../../../src/renderer/stores/sale'
import { SaleScreen, flushDraftAroundSave } from '../../../src/renderer/screens/sale/SaleScreen'
import { useBarcodeWedge } from '../../../src/renderer/screens/sale/useBarcodeWedge'

it('renders the empty sale screen with its CTA', () => {
  useSaleStore.getState().clear()
  render(<SaleScreen />)
  expect(screen.getByText('البيع')).toBeTruthy()
})

it('adds a quick-sale line via the store and shows the total', () => {
  useSaleStore.getState().clear()
  useSaleStore.getState().addLine({ description: 'بيع متنوع', qty: 1, unitPrice: 2500 })
  render(<SaleScreen />)
  expect(screen.getAllByText(/25\.00/)[0]).toBeTruthy()
})

it('flushes the pending draft, saves, then clears the draft around a payment', async () => {
  const calls: string[] = []
  const setDraft = vi.fn(async () => { calls.push('setDraft') })
  const saveSale = vi.fn(async () => { calls.push('saveSale'); return { invoice: { id: 1 } } })
  const clearDraft = vi.fn(async () => { calls.push('clearDraft') })
  // the load-bearing wiring: the debounced draft is flushed BEFORE saveSale, and cleared AFTER it.
  await flushDraftAroundSave({ setDraft, saveSale, clearDraft },
    { branchId: 1, onCredit: 0, paidCash: 2500, lines: [{ description: 'بيع متنوع', qty: 1, unitPrice: 2500 }] })
  expect(calls).toEqual(['setDraft', 'saveSale', 'clearDraft'])
})

it('useBarcodeWedge calls onScan on a fast keystroke burst terminated by Enter', () => {
  const onScan = vi.fn()
  renderHook(() => useBarcodeWedge(onScan))
  for (const ch of '6221031') window.dispatchEvent(new KeyboardEvent('keydown', { key: ch }))
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
  expect(onScan).toHaveBeenCalledWith('6221031')
})
