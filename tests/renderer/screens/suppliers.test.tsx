// @vitest-environment jsdom
// tests/renderer/screens/suppliers.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

const state = vi.hoisted(() => ({
  // payable ledger (balance > 0)
  payables: [{ id: 1, name: 'مخزن النور للجملة', balance: 87500, phone: '0100 700 1122', ageDays: 0, lastNote: null }],
  // all suppliers — includes a settled/zero-balance one the ledger omits
  options: [
    { id: 1, name: 'مخزن النور للجملة', phone: '0100 700 1122', balance: 87500 },
    { id: 2, name: 'مورد جديد خالص', phone: '0111', balance: 0 },
  ],
}))

vi.mock('../../../src/renderer/lib/trpc', () => ({
  trpc: {
    useUtils: () => ({
      parties: {
        listSuppliers: { invalidate: vi.fn() },
        listSupplierOptions: { invalidate: vi.fn() },
        supplierStatement: { invalidate: vi.fn() },
      },
    }),
    parties: {
      listSuppliers: { useQuery: () => ({ data: state.payables, isLoading: false }) },
      listSupplierOptions: { useQuery: () => ({ data: state.options, isLoading: false }) },
      getSupplier: { useQuery: ({ id }: { id: number }) => ({ data: { id, name: state.options.find((o) => o.id === id)?.name ?? '', balance: 0, phone: null, creditLimit: null, notes: null } }) },
      supplierStatement: { useQuery: () => ({ data: [], isLoading: false }) },
      createSupplier: { useMutation: (opts: { onSuccess?: (d: { id: number }) => void }) => ({ mutate: () => opts.onSuccess?.({ id: 2 }), isPending: false }) },
    },
  },
}))

import { SuppliersScreen } from '../../../src/renderer/screens/suppliers/SuppliersScreen'
import { useSuppliersStore } from '../../../src/renderer/stores/suppliers'

beforeEach(() => {
  useSuppliersStore.setState({ selectedId: null })
})

it('renders the payable total and a payable card', () => {
  render(<SuppliersScreen />)
  expect(screen.getByText('مخزن النور للجملة')).toBeTruthy()
  expect(screen.getByText('انت عليك للموردين')).toBeTruthy()
})

it('the "all suppliers" tab lists zero-balance suppliers without searching', () => {
  render(<SuppliersScreen />)
  expect(screen.queryByText('مورد جديد خالص')).toBeNull() // payables-only by default
  fireEvent.click(screen.getByRole('button', { name: 'كل الموردين' }))
  expect(screen.getByText('مورد جديد خالص')).toBeTruthy() // now the full list shows, no query needed
})

it('search reaches a zero-balance supplier the payable ledger omits, and selecting opens its statement', () => {
  render(<SuppliersScreen />)
  expect(screen.queryByText('مورد جديد خالص')).toBeNull()
  fireEvent.change(screen.getByLabelText('دوّر على أي مورد بالاسم أو التليفون'), { target: { value: 'جديد' } })
  const hit = screen.getByText('مورد جديد خالص')
  expect(hit).toBeTruthy()
  fireEvent.click(hit)
  expect(useSuppliersStore.getState().selectedId).toBe(2)
})

it('creating a supplier selects it and confirms with a toast', async () => {
  render(<SuppliersScreen />)
  fireEvent.click(screen.getByRole('button', { name: 'مورد جديد' }))
  fireEvent.change(screen.getByLabelText('الاسم'), { target: { value: 'مورد جديد خالص' } })
  fireEvent.click(screen.getByRole('button', { name: 'سجّل المورد' }))
  await waitFor(() => expect(useSuppliersStore.getState().selectedId).toBe(2))
  expect(screen.getByText('اتسجل المورد')).toBeTruthy()
})
