// @vitest-environment jsdom
// tests/renderer/screens/settings/PrinterPanel.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

vi.mock('../../../../src/renderer/lib/trpc', () => ({
  trpc: {
    printing: {
      getPrinters: { useQuery: () => ({ data: { printers: ['Xprinter 80mm'] } }) },
      testPage: { useMutation: () => ({ mutateAsync: vi.fn().mockResolvedValue({ result: { ok: true, via: 'primary' } }) }) },
    },
  },
}))

import { PrinterPanel } from '../../../../src/renderer/screens/settings/panels/PrinterPanel'

it('renders the printer panel with the test-page button and width options', () => {
  render(<PrinterPanel />)
  expect(screen.getByText('طباعة تجريبية')).toBeTruthy()
  expect(screen.getByText('إيصال 80 مم')).toBeTruthy()
  expect(screen.getByText('إيصال 58 مم')).toBeTruthy()
})

it('shows a success toast after a successful test print', async () => {
  render(<PrinterPanel />)
  fireEvent.click(screen.getByText('طباعة تجريبية'))
  await waitFor(() => expect(screen.getByText('الطابعة جاهزة')).toBeTruthy())
})
