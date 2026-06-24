// @vitest-environment jsdom
// tests/renderer/screens/expenses.test.tsx
import { render, screen } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

vi.mock('../../../src/renderer/lib/trpc', () => ({
  trpc: {
    cash: {
      listMovements: { useQuery: () => ({ data: [
        { id: 1, type: 'expense', amount: 41000, expenseCategory: 'electricity', note: 'فاتورة', createdAt: 0 },
        { id: 2, type: 'expense', amount: 12000, expenseCategory: 'transport', note: null, createdAt: 0 },
      ], isLoading: false }) },
      recordExpense: { useMutation: () => ({ mutate: () => {}, isPending: false }) },
    },
    useUtils: () => ({ cash: { listMovements: { invalidate: () => {} } } }),
  },
}))

import { ExpensesScreen } from '../../../src/renderer/screens/expenses/ExpensesScreen'

it('renders the entry form and today total (53,000 قرش = 530.00)', () => {
  render(<ExpensesScreen />)
  expect(screen.getByText('سجّل مصروف')).toBeTruthy()
  expect(screen.getByText('مصروفات النهارده')).toBeTruthy()
  expect(screen.getByText(/530\.00/)).toBeTruthy()
})
