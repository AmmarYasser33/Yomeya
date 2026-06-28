// @vitest-environment jsdom
// Money-movement mutations must invalidate the cross-screen caches their effect touches, so the
// always-mounted TopBar drawer pill + the party lists refresh in real time (not on a 10s poll).
import { render, screen, fireEvent } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

const invalidateMoney = vi.hoisted(() => vi.fn())
const cust = vi.hoisted(() => ({
  listCustomers: vi.fn(), listCustomerOptions: vi.fn(), getCustomer: vi.fn(), customerStatement: vi.fn(),
}))
const supp = vi.hoisted(() => ({
  listSuppliers: vi.fn(), listSupplierOptions: vi.fn(), getSupplier: vi.fn(), supplierStatement: vi.fn(),
}))

vi.mock('../../src/renderer/lib/queryClient', () => ({ invalidateMoney }))
vi.mock('../../src/renderer/lib/trpc', () => ({
  trpc: {
    useUtils: () => ({
      parties: {
        listCustomers: { invalidate: cust.listCustomers },
        listCustomerOptions: { invalidate: cust.listCustomerOptions },
        getCustomer: { invalidate: cust.getCustomer },
        customerStatement: { invalidate: cust.customerStatement },
        listSuppliers: { invalidate: supp.listSuppliers },
        listSupplierOptions: { invalidate: supp.listSupplierOptions },
        getSupplier: { invalidate: supp.getSupplier },
        supplierStatement: { invalidate: supp.supplierStatement },
      },
    }),
    parties: {
      getCustomer: { useQuery: () => ({ data: { id: 1, name: 'سامي', balance: 5000, phone: null, creditLimit: null, notes: null } }) },
      getSupplier: { useQuery: () => ({ data: { id: 2, name: 'مخزن', balance: 8000, phone: null, creditLimit: null, notes: null } }) },
      collect: { useMutation: (opts: { onSuccess?: () => void }) => ({ mutate: () => opts.onSuccess?.(), isPending: false }) },
      pay: { useMutation: (opts: { onSuccess?: () => void }) => ({ mutate: () => opts.onSuccess?.(), isPending: false }) },
    },
  },
}))

import { CollectModal } from '../../src/renderer/screens/customers/CollectModal'
import { PayModal } from '../../src/renderer/screens/suppliers/PayModal'

beforeEach(() => {
  invalidateMoney.mockClear()
  Object.values(cust).forEach((f) => f.mockClear())
  Object.values(supp).forEach((f) => f.mockClear())
})

it('a collection invalidates the all-customers list, the customer detail, and the drawer', () => {
  render(<CollectModal customerId={1} open onClose={() => {}} />)
  fireEvent.change(screen.getByLabelText('المبلغ المُحصَّل'), { target: { value: '30' } })
  fireEvent.click(screen.getByRole('button', { name: 'سدّد' }))
  expect(cust.listCustomers).toHaveBeenCalled()      // debtor ledger (already worked)
  expect(cust.listCustomerOptions).toHaveBeenCalled() // all-customers tab + search (was stale)
  expect(cust.getCustomer).toHaveBeenCalledWith({ id: 1 })
  expect(invalidateMoney).toHaveBeenCalled()          // TopBar drawer pill
})

it('a supplier payment invalidates the all-suppliers list, the supplier detail, and the drawer', () => {
  render(<PayModal supplierId={2} open onClose={() => {}} />)
  fireEvent.change(screen.getByLabelText('المبلغ'), { target: { value: '50' } })
  fireEvent.click(screen.getByRole('button', { name: 'ادفع له' }))
  expect(supp.listSuppliers).toHaveBeenCalled()
  expect(supp.listSupplierOptions).toHaveBeenCalled()
  expect(supp.getSupplier).toHaveBeenCalledWith({ id: 2 })
  expect(invalidateMoney).toHaveBeenCalled()
})
