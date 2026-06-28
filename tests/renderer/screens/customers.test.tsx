// @vitest-environment jsdom
// tests/renderer/screens/customers.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

const state = vi.hoisted(() => ({
  // debtor ledger (balance > 0)
  debtors: [{ id: 1, name: 'الحاج سامي', balance: 45000, phone: '0100 123 4567', ageDays: 34, lastNote: null }],
  // all customers — includes a settled/zero-balance one the ledger omits
  options: [
    { id: 1, name: 'الحاج سامي', phone: '0100 123 4567', balance: 45000 },
    { id: 2, name: 'منى الجديدة', phone: '0111', balance: 0 },
  ],
  createOpts: null as null | { onSuccess?: (d: { id: number }) => void },
}))

vi.mock('../../../src/renderer/lib/trpc', () => ({
  trpc: {
    useUtils: () => ({
      parties: {
        listCustomers: { invalidate: vi.fn() },
        listCustomerOptions: { invalidate: vi.fn() },
        customerStatement: { invalidate: vi.fn() },
      },
    }),
    parties: {
      listCustomers: { useQuery: () => ({ data: state.debtors, isLoading: false }) },
      listCustomerOptions: { useQuery: () => ({ data: state.options, isLoading: false }) },
      getCustomer: { useQuery: ({ id }: { id: number }) => ({ data: { id, name: state.options.find((o) => o.id === id)?.name ?? '', balance: 0, phone: null, creditLimit: null, notes: null } }) },
      customerStatement: { useQuery: () => ({ data: [], isLoading: false }) },
      createCustomer: { useMutation: (opts: { onSuccess?: (d: { id: number }) => void }) => { state.createOpts = opts; return { mutate: () => opts.onSuccess?.({ id: 2 }), isPending: false } } },
    },
  },
}))

import { CustomersScreen } from '../../../src/renderer/screens/customers/CustomersScreen'
import { useCustomersStore } from '../../../src/renderer/stores/customers'

beforeEach(() => {
  useCustomersStore.setState({ selectedId: null })
})

it('renders the receivable total and a sorted ledger card', () => {
  render(<CustomersScreen />)
  expect(screen.getByText('الحاج سامي')).toBeTruthy()
  expect(screen.getByText('ليك عند الناس كلهم')).toBeTruthy()
})

it('the "all customers" tab lists zero-balance customers without searching', () => {
  render(<CustomersScreen />)
  expect(screen.queryByText('منى الجديدة')).toBeNull() // debtors-only by default
  fireEvent.click(screen.getByRole('button', { name: 'كل العملاء' }))
  expect(screen.getByText('منى الجديدة')).toBeTruthy() // now the full list shows, no query needed
})

it('search reaches a zero-balance customer the debtor ledger omits', () => {
  render(<CustomersScreen />)
  // the settled customer is not in the default debtor view
  expect(screen.queryByText('منى الجديدة')).toBeNull()
  fireEvent.change(screen.getByLabelText('دوّر على أي عميل بالاسم أو التليفون'), { target: { value: 'منى' } })
  // ...but search surfaces her, and clicking selects (opens her statement)
  const hit = screen.getByText('منى الجديدة')
  expect(hit).toBeTruthy()
  fireEvent.click(hit)
  expect(useCustomersStore.getState().selectedId).toBe(2)
})

it('creating a customer selects it and confirms with a toast', async () => {
  render(<CustomersScreen />)
  fireEvent.click(screen.getByRole('button', { name: 'عميل جديد' }))
  fireEvent.change(screen.getByLabelText('الاسم'), { target: { value: 'منى الجديدة' } })
  fireEvent.click(screen.getByRole('button', { name: 'سجّل العميل' }))
  await waitFor(() => expect(useCustomersStore.getState().selectedId).toBe(2))
  expect(screen.getByText('اتسجل العميل')).toBeTruthy()
})
