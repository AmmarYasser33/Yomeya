// @vitest-environment jsdom
// tests/renderer/screens/reports-pnl.test.tsx
import { render, screen } from '@testing-library/react'
import { it, expect } from 'vitest'
import { PnlLadder } from '../../../src/renderer/screens/reports/MonthlyPnlReport'

it('renders the stepped ladder with the owner-draw separated below net', () => {
  render(<PnlLadder pnl={{ month: '2026-05', sales: 4640000, cogs: 3000000, grossProfit: 1640000, expenses: 200000, shrinkage: 0, netProfit: 1440000, ownerDraw: 650000, provisionalCount: 0, provisionalSubtotal: 0 }} />)
  expect(screen.getByText('بعت بكام؟')).toBeTruthy()
  expect(screen.getByText(/الصافي/)).toBeTruthy()
  expect(screen.getByText(/سحب شخصي/)).toBeTruthy()
})

it('shows the provisional-cost note only when provisional lines exist', () => {
  render(<PnlLadder pnl={{ month: '2026-06', sales: 7500, cogs: 10000, grossProfit: -2500, expenses: 9300, shrinkage: 10000, netProfit: -21800, ownerDraw: 6500, provisionalCount: 1, provisionalSubtotal: 15000 }} />)
  expect(screen.getByRole('note')).toBeTruthy()
})
