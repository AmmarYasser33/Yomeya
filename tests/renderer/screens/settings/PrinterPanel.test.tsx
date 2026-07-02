// @vitest-environment jsdom
// tests/renderer/screens/settings/PrinterPanel.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'
import { usePrintingStore } from '../../../../src/renderer/stores/printing'

const setPrinterMutate = vi.fn()

vi.mock('../../../../src/renderer/lib/trpc', () => ({
  trpc: {
    printing: {
      getPrinters: { useQuery: () => ({ data: { printers: ['Xprinter 80mm'] } }) },
      testPage: { useMutation: () => ({ mutateAsync: vi.fn().mockResolvedValue({ result: { ok: true, via: 'primary' } }) }) },
    },
    settings: {
      getPrinter: { useQuery: () => ({ data: { printerName: 'Xprinter 80mm', widthMm: 58, drawerKick: true } }) },
      setPrinter: { useMutation: () => ({ mutate: setPrinterMutate }) },
    },
  },
}))

import { PrinterPanel } from '../../../../src/renderer/screens/settings/panels/PrinterPanel'

beforeEach(() => {
  setPrinterMutate.mockClear()
  usePrintingStore.setState({ settings: { widthMm: 80, drawerKick: false } })
})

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

it('hydrates the store from the persisted printer config on mount', async () => {
  render(<PrinterPanel />)
  await waitFor(() => expect(usePrintingStore.getState().settings).toEqual({
    printerName: 'Xprinter 80mm',
    widthMm: 58,
    drawerKick: true,
  }))
})

it('persists a control change via settings.setPrinter and shows the saved toast', async () => {
  render(<PrinterPanel />)
  await waitFor(() => expect(usePrintingStore.getState().settings.widthMm).toBe(58))
  fireEvent.click(screen.getByText('إيصال 80 مم'))
  await waitFor(() => expect(setPrinterMutate).toHaveBeenCalled())
  expect(setPrinterMutate.mock.calls[0][0]).toEqual({ widthMm: 80, drawerKick: true, printerName: 'Xprinter 80mm' })
  // The mutation's onSuccess callback (passed as the mutate call's 2nd arg) drives the saved toast.
  setPrinterMutate.mock.calls[0][1].onSuccess()
  await waitFor(() => expect(screen.getByText('اتسجلت إعدادات الطابعة')).toBeTruthy())
})
