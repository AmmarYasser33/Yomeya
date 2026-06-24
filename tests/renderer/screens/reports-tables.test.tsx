// @vitest-environment jsdom
// tests/renderer/screens/reports-tables.test.tsx
import { render, screen } from '@testing-library/react'
import { it, expect } from 'vitest'
import { LowStockTable } from '../../../src/renderer/screens/reports/LowStockReport'
import { DebtAgingTable } from '../../../src/renderer/screens/reports/DebtAgingReport'

it('renders the printable low-stock rows at variant granularity', () => {
  render(<LowStockTable rows={[
    { level: 'item', itemId: 1, variantId: null, name: 'شاي العروسة', qty: 0, reorderLevel: 5 },
    { level: 'variant', itemId: 3, variantId: 1, name: 'عباية كلوش 54 أسود', qty: -1, reorderLevel: 3 },
  ]} />)
  expect(screen.getByText('شاي العروسة')).toBeTruthy()
  expect(screen.getByText('عباية كلوش 54 أسود')).toBeTruthy()
})

it('renders aged debt with an aging badge oldest-first', () => {
  render(<DebtAgingTable rows={[
    { customerId: 1, name: 'الحاج سامي', balance: 30000, oldestUnpaidMs: 0, ageDays: 44 },
    { customerId: 2, name: 'أم خالد', balance: 15000, oldestUnpaidMs: 0, ageDays: 0 },
  ]} />)
  expect(screen.getByText('الحاج سامي')).toBeTruthy()
  expect(screen.getByText(/متأخر/)).toBeTruthy() // DebtAgeBadge danger copy for > 30 days
})
