// @vitest-environment jsdom
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

const { saveSale, printReceipt, mockClient } = vi.hoisted(() => {
  const noop = async () => {}
  const saveSale = vi.fn(async (_draft: { paidCash: number; onCredit: number }) => ({ invoice: { id: 42 } }))
  const printReceipt = vi.fn(async (_input: { invoiceId: number }) => ({ result: { ok: true, via: 'primary' } }))
  return {
    saveSale,
    printReceipt,
    mockClient: {
      pos: {
        getDraft: { query: async () => null },
        searchItems: { query: async () => [] },
        quickItems: { query: async () => [] },
        setDraft: { mutate: noop },
        saveSale: { mutate: saveSale },
        clearDraft: { mutate: noop },
      },
      printing: {
        printReceipt: { mutate: printReceipt },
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

beforeEach(() => {
  saveSale.mockClear()
  printReceipt.mockClear()
  useSaleStore.getState().clear()
})

it('the print-receipt button does not appear until a sale has been saved', () => {
  useSaleStore.getState().addLine({ description: 'بيع متنوع', qty: 1, unitPrice: 5000 })
  render(<SaleScreen />)
  expect(screen.queryByRole('button', { name: /اطبع الإيصال/ })).toBeNull()
})

it('clicking print receipt after a sale calls printReceipt with the just-saved invoice id', async () => {
  useSaleStore.getState().addLine({ description: 'بيع متنوع', qty: 1, unitPrice: 5000 })
  render(<SaleScreen />)
  fireEvent.click(screen.getByRole('button', { name: /كاش/ }))
  const input = await screen.findByPlaceholderText('50.00')
  fireEvent.change(input, { target: { value: '50' } })
  fireEvent.click(screen.getByRole('button', { name: /تمام البيعة/ }))
  await waitFor(() => expect(saveSale).toHaveBeenCalledTimes(1))

  const printBtn = await screen.findByRole('button', { name: /اطبع الإيصال/ })
  fireEvent.click(printBtn)
  await waitFor(() => expect(printReceipt).toHaveBeenCalledWith({ invoiceId: 42 }))
})

it('shows the printing.failed toast when printReceipt rejects', async () => {
  printReceipt.mockRejectedValueOnce(new Error('no printer'))
  useSaleStore.getState().addLine({ description: 'بيع متنوع', qty: 1, unitPrice: 5000 })
  render(<SaleScreen />)
  fireEvent.click(screen.getByRole('button', { name: /كاش/ }))
  const input = await screen.findByPlaceholderText('50.00')
  fireEvent.change(input, { target: { value: '50' } })
  fireEvent.click(screen.getByRole('button', { name: /تمام البيعة/ }))
  await waitFor(() => expect(saveSale).toHaveBeenCalledTimes(1))

  const printBtn = await screen.findByRole('button', { name: /اطبع الإيصال/ })
  fireEvent.click(printBtn)
  await waitFor(() => expect(screen.getByText('الطابعة مش مستجيبة — الفاتورة محفوظة، جرّب تاني')).toBeTruthy())
})

it('shows the printing.failed toast (not success) when printReceipt resolves with ok:false', async () => {
  printReceipt.mockResolvedValueOnce({ result: { ok: false, via: 'none' } })
  useSaleStore.getState().addLine({ description: 'بيع متنوع', qty: 1, unitPrice: 5000 })
  render(<SaleScreen />)
  fireEvent.click(screen.getByRole('button', { name: /كاش/ }))
  const input = await screen.findByPlaceholderText('50.00')
  fireEvent.change(input, { target: { value: '50' } })
  fireEvent.click(screen.getByRole('button', { name: /تمام البيعة/ }))
  await waitFor(() => expect(saveSale).toHaveBeenCalledTimes(1))

  const printBtn = await screen.findByRole('button', { name: /اطبع الإيصال/ })
  fireEvent.click(printBtn)
  await waitFor(() => expect(screen.getByText('الطابعة مش مستجيبة — الفاتورة محفوظة، جرّب تاني')).toBeTruthy())
})

it('shows the receipt-printed toast when printReceipt resolves with ok:true', async () => {
  useSaleStore.getState().addLine({ description: 'بيع متنوع', qty: 1, unitPrice: 5000 })
  render(<SaleScreen />)
  fireEvent.click(screen.getByRole('button', { name: /كاش/ }))
  const input = await screen.findByPlaceholderText('50.00')
  fireEvent.change(input, { target: { value: '50' } })
  fireEvent.click(screen.getByRole('button', { name: /تمام البيعة/ }))
  await waitFor(() => expect(saveSale).toHaveBeenCalledTimes(1))

  const printBtn = await screen.findByRole('button', { name: /اطبع الإيصال/ })
  fireEvent.click(printBtn)
  await waitFor(() => expect(screen.getByText('الإيصال اتطبع')).toBeTruthy())
})
