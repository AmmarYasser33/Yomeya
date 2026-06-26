// @vitest-environment jsdom
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

const { saveSale, mockClient } = vi.hoisted(() => {
  const saveSale = vi.fn(async (_draft: { paidCash: number; onCredit: number }) => ({ invoice: { id: 1 } }))
  const noop = async () => {}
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

vi.mock('../../../src/renderer/lib/trpc', async (orig) => {
  const actual = (await orig()) as Record<string, unknown>
  return { ...actual, makeTrpcClient: () => mockClient }
})

import { useSaleStore } from '../../../src/renderer/stores/sale'
import { SaleScreen } from '../../../src/renderer/screens/sale/SaleScreen'

beforeEach(() => {
  saveSale.mockClear()
  useSaleStore.getState().clear()
})

it('records paidCash = total when the customer overpays (change is returned, sale stays balanced)', async () => {
  useSaleStore.getState().addLine({ description: 'بيع متنوع', qty: 1, unitPrice: 8000 }) // total 80.00
  render(<SaleScreen />)
  fireEvent.click(screen.getByRole('button', { name: /كاش/ })) // open the payment modal
  const input = await screen.findByPlaceholderText('80.00')
  fireEvent.change(input, { target: { value: '100' } }) // tender 100.00 for an 80.00 sale
  fireEvent.click(screen.getByRole('button', { name: /تمام البيعة/ }))
  await waitFor(() => expect(saveSale).toHaveBeenCalledTimes(1))
  const draft = saveSale.mock.calls[0][0]
  expect(draft.paidCash).toBe(8000) // total, NOT the 10000 tendered
  expect(draft.onCredit).toBe(0)
  expect(draft.paidCash + draft.onCredit).toBe(8000) // balanced → saveSale won't reject
})
