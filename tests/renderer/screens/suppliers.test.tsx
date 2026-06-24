// @vitest-environment jsdom
// tests/renderer/screens/suppliers.test.tsx
import { render, screen } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

vi.mock('../../../src/renderer/lib/trpc', () => ({
  trpc: {
    parties: {
      listSuppliers: { useQuery: () => ({ data: [
        { id: 1, name: 'مخزن النور للجملة', balance: 87500, phone: '0100 700 1122', ageDays: 0, lastNote: null },
      ], isLoading: false }) },
    },
  },
}))

import { SuppliersScreen } from '../../../src/renderer/screens/suppliers/SuppliersScreen'

it('renders the payable total and a supplier card', () => {
  render(<SuppliersScreen />)
  expect(screen.getByText('مخزن النور للجملة')).toBeTruthy()
  expect(screen.getByText('انت عليك للموردين')).toBeTruthy()
})
