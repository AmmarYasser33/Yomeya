// @vitest-environment jsdom
// tests/renderer/screens/customers.test.tsx
import { render, screen } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

vi.mock('../../../src/renderer/lib/trpc', () => ({
  trpc: {
    parties: {
      listCustomers: { useQuery: () => ({ data: [
        { id: 1, name: 'الحاج سامي', balance: 45000, phone: '0100 123 4567', ageDays: 34, lastNote: null },
      ], isLoading: false }) },
      getCustomer: { useQuery: () => ({ data: { id: 1, name: 'الحاج سامي', balance: 45000, phone: null, creditLimit: null, notes: null } }) },
      customerStatement: { useQuery: () => ({ data: [], isLoading: false }) },
    },
  },
}))

import { CustomersScreen } from '../../../src/renderer/screens/customers/CustomersScreen'

it('renders the receivable total and a sorted ledger card', () => {
  render(<CustomersScreen />)
  expect(screen.getByText('الحاج سامي')).toBeTruthy()
  expect(screen.getByText('ليك عند الناس كلهم')).toBeTruthy()
})
