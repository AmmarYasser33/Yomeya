// @vitest-environment jsdom
import { render, screen, fireEvent } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

vi.mock('../../../src/renderer/lib/trpc', () => ({
  trpc: {
    useUtils: () => ({ parties: { listCustomers: { invalidate: vi.fn() }, customerStatement: { invalidate: vi.fn() } } }),
    parties: {
      getCustomer: { useQuery: () => ({ data: { id: 1, name: 'الحاج سامي', balance: 45000, phone: null, creditLimit: null, notes: null } }) },
      collect: { useMutation: () => ({ mutate: vi.fn(), isPending: false }) },
    },
  },
}))

import { CollectModal } from '../../../src/renderer/screens/customers/CollectModal'

it('warns only when the collected amount exceeds what the customer owes', () => {
  render(<CollectModal customerId={1} open onClose={() => {}} />)
  const input = screen.getByLabelText('المبلغ المُحصَّل')
  // balance is 450.00 (45000 piastres) — collecting 300.00 is fine, no warning
  fireEvent.change(input, { target: { value: '300' } })
  expect(screen.queryByText(/أكبر من اللي عليه/)).toBeNull()
  // collecting 500.00 overpays -> the warning appears
  fireEvent.change(input, { target: { value: '500' } })
  expect(screen.getByText(/أكبر من اللي عليه/)).toBeTruthy()
})
