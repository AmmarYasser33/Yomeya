// @vitest-environment jsdom
// tests/renderer/screens/sale.test.tsx
import { render, screen, renderHook, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi } from 'vitest'
import { useSaleStore } from '../../../src/renderer/stores/sale'
import { SaleScreen, flushDraftAroundSave } from '../../../src/renderer/screens/sale/SaleScreen'
import { useBarcodeWedge } from '../../../src/renderer/screens/sale/useBarcodeWedge'
import * as trpcLib from '../../../src/renderer/lib/trpc'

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

it('prints the last saved invoice via the public printReceipt procedure on button click', async () => {
  const printReceiptMutate = vi.fn().mockResolvedValue({ result: { ok: true, via: 'primary' } })
  const fakeClient = {
    pos: {
      getDraft: { query: vi.fn().mockResolvedValue(null) },
      quickItems: { query: vi.fn().mockResolvedValue([]) },
      searchItems: { query: vi.fn().mockResolvedValue([]) },
      setDraft: { mutate: vi.fn().mockResolvedValue(undefined) },
      saveSale: { mutate: vi.fn().mockResolvedValue({ invoice: { id: 42 } }) },
      clearDraft: { mutate: vi.fn().mockResolvedValue(undefined) },
    },
    printing: {
      printReceipt: { mutate: printReceiptMutate },
    },
  }
  vi.spyOn(trpcLib, 'makeTrpcClient').mockReturnValue(fakeClient as unknown as ReturnType<typeof trpcLib.makeTrpcClient>)

  useSaleStore.getState().clear()
  useSaleStore.getState().addLine({ description: 'بيع متنوع', qty: 1, unitPrice: 2500 })
  render(<SaleScreen />)

  // Before any sale is saved, there is nothing to reprint.
  expect(screen.queryByText('اطبع الإيصال')).toBeNull()

  fireEvent.click(screen.getByText('كاش'))
  const confirmBtn = await screen.findByText('تمام البيعة')
  fireEvent.click(confirmBtn)

  const printBtn = await screen.findByText('اطبع الإيصال')
  fireEvent.click(printBtn)

  await waitFor(() => expect(printReceiptMutate).toHaveBeenCalledWith({ invoiceId: 42 }))

  vi.restoreAllMocks()
})
