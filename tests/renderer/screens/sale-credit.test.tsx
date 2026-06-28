// @vitest-environment jsdom
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

const { saveSale, mockClient } = vi.hoisted(() => {
  const noop = async () => {}
  const saveSale = vi.fn(async (_d: { paidCash: number; onCredit: number; customerId?: number }) => ({ invoice: { id: 1 } }))
  return {
    saveSale,
    mockClient: {
      pos: {
        getDraft: { query: async () => null },
        searchItems: { query: async () => [] },
        setDraft: { mutate: noop },
        saveSale: { mutate: saveSale },
        clearDraft: { mutate: noop },
      },
    },
  }
})

// SaleScreen uses the vanilla makeTrpcClient; CustomerPicker uses the provider `trpc` hooks.
// Mock both so the underpay -> pick-customer -> credit flow renders without a real Provider.
vi.mock('../../../src/renderer/lib/trpc', async (orig) => {
  const actual = (await orig()) as Record<string, unknown>
  return {
    ...actual,
    makeTrpcClient: () => mockClient,
    trpc: {
      parties: {
        listCustomerOptions: {
          useQuery: () => ({ data: [{ id: 7, name: 'الحاج سامي', phone: '0100' }] }),
        },
      },
    },
  }
})

import { useSaleStore } from '../../../src/renderer/stores/sale'
import { SaleScreen } from '../../../src/renderer/screens/sale/SaleScreen'

beforeEach(() => {
  saveSale.mockClear()
  useSaleStore.getState().clear()
})

it('underpay becomes customer credit: paidCash = received, onCredit = remainder, customerId set', async () => {
  useSaleStore.getState().addLine({ description: 'بيع متنوع', qty: 1, unitPrice: 10000 }) // total 100.00
  render(<SaleScreen />)
  fireEvent.click(screen.getByRole('button', { name: /كاش/ }))
  const input = await screen.findByPlaceholderText('100.00')
  fireEvent.change(input, { target: { value: '60' } }) // pays 60.00 -> 40.00 on credit

  // Confirm must be blocked until a customer is chosen (credit needs a customer).
  const confirmBtn = screen.getByRole('button', { name: /تمام البيعة/ }) as HTMLButtonElement
  expect(confirmBtn.disabled).toBe(true)

  // Pick the customer through the picker.
  fireEvent.click(screen.getByRole('button', { name: /اختر العميل/ }))
  fireEvent.click(await screen.findByText(/الحاج سامي/))

  await waitFor(() => expect((screen.getByRole('button', { name: /تمام البيعة/ }) as HTMLButtonElement).disabled).toBe(false))
  fireEvent.click(screen.getByRole('button', { name: /تمام البيعة/ }))

  await waitFor(() => expect(saveSale).toHaveBeenCalledTimes(1))
  const draft = saveSale.mock.calls[0][0]
  expect(draft.paidCash).toBe(6000)
  expect(draft.onCredit).toBe(4000)
  expect(draft.customerId).toBe(7)
  expect(draft.paidCash + draft.onCredit).toBe(10000) // balanced
})
