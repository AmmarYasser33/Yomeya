// @vitest-environment jsdom
// tests/renderer/screens/reports.test.tsx
import { render, screen } from '@testing-library/react'
import { it, expect, vi } from 'vitest'
import { ReportRail } from '../../../src/renderer/screens/reports/ReportRail'

it('renders the six-report rail with the day-summary label', () => {
  render(<ReportRail active="daySummary" onSelect={vi.fn()} />)
  expect(screen.getByText('ملخص اليوم')).toBeTruthy()
  expect(screen.getByText('الأرباح والخسائر')).toBeTruthy()
  expect(screen.getByText('كشف الخزنة')).toBeTruthy()
})
