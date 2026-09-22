// @vitest-environment jsdom
// tests/renderer/screens/close-commit-guard.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

// The close now takes a backup, so it stays in flight for seconds instead of milliseconds. The F9
// shortcut bypasses the confirm button's disabled state entirely, so that window is long enough for
// a second press to seal an empty session on top of the real one.
const closeDay = vi.hoisted(() =>
  vi.fn(() => new Promise((resolve) => setTimeout(() => resolve({
    dayClose: { id: 1, businessDate: '2026-09-12', opening: 0, expected: 4000, counted: 4000, diff: 0, note: null, createdAt: 1 },
    summary: { sales: 4000, invoiceCount: 1, grossProfit: 1000, newCredit: 0, expenses: 0 },
    backup: { ok: true, at: 1, usb: 'absent' },
  }), 40))),
)

vi.mock('../../../src/renderer/lib/trpc', () => ({
  makeTrpcClient: () => ({
    close: {
      closeDay: { mutate: closeDay },
      getExpected: { query: vi.fn().mockResolvedValue({ opening: 0, expected: 4000, breakdown: { in: 4000, out: 0 } }) },
      lastClose: { query: vi.fn().mockResolvedValue(null) },
    },
  }),
}))

vi.mock('../../../src/renderer/lib/queryClient', () => ({
  invalidateMoney: vi.fn(),
  invalidateBackup: vi.fn(),
}))

import { CloseScreen } from '../../../src/renderer/screens/close/CloseScreen'
import { t } from '../../../src/renderer/i18n'

it('a second F9 while the close is still running cannot seal a second session', async () => {
  closeDay.mockClear()
  render(<CloseScreen />)

  fireEvent.click(await screen.findByRole('button', { name: t('close.goCount') }))
  fireEvent.change(screen.getByLabelText(t('close.counted')), { target: { value: '40.00' } })

  // Two presses inside the in-flight window — an owner double-tapping, or holding the key down.
  fireEvent.keyDown(window, { key: 'F9' })
  fireEvent.keyDown(window, { key: 'F9' })

  await waitFor(() => expect(screen.getByText(t('close.doneToday'))).toBeTruthy())
  expect(closeDay).toHaveBeenCalledTimes(1)
})

it('a close whose copy stayed on this PC says so under the pill, politely', async () => {
  render(<CloseScreen />)
  fireEvent.click(await screen.findByRole('button', { name: t('close.goCount') }))
  fireEvent.change(screen.getByLabelText(t('close.counted')), { target: { value: '40.00' } })
  fireEvent.keyDown(window, { key: 'F9' })
  const line = await screen.findByText(t('close.usbAbsent'))
  expect(line.getAttribute('role')).toBe('status') // a nudge, never an alert
})

it('a close whose copy reached the stick adds no line', async () => {
  closeDay.mockImplementationOnce(async () => ({
    dayClose: { id: 2, businessDate: '2026-09-12', opening: 0, expected: 4000, counted: 4000, diff: 0, note: null, createdAt: 2 },
    summary: { sales: 4000, invoiceCount: 1, grossProfit: 1000, newCredit: 0, expenses: 0 },
    backup: { ok: true, at: 2, usb: 'copied' },
  }))
  render(<CloseScreen />)
  fireEvent.click(await screen.findByRole('button', { name: t('close.goCount') }))
  fireEvent.change(screen.getByLabelText(t('close.counted')), { target: { value: '40.00' } })
  fireEvent.keyDown(window, { key: 'F9' })
  await screen.findByText(t('close.doneToday'))
  expect(screen.queryByText(t('close.usbAbsent'))).toBeNull()
  expect(screen.queryByText(t('close.usbFailed'))).toBeNull()
})
