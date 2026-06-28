// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

const hooks = vi.hoisted(() => ({
  drawer: vi.fn((_input?: unknown, _opts?: { enabled?: boolean }) => ({ data: { piastres: 123450 } })),
  backup: vi.fn((_input?: unknown, _opts?: { enabled?: boolean }) => ({ data: { pillStatus: 'syncing', lastTime: '٣ مساءً', lastOk: 1, pending: 1 } })),
}))

vi.mock('../../../src/renderer/lib/trpc', () => ({
  trpc: {
    cash: { drawerBalance: { useQuery: hooks.drawer } },
    backup: { status: { useQuery: hooks.backup } },
  },
}))

import { TopBar } from '../../../src/renderer/app/TopBar'
import { useAppStore } from '../../../src/renderer/stores/root'

beforeEach(() => {
  hooks.drawer.mockClear()
  hooks.backup.mockClear()
  useAppStore.getState().unlock() // unlocked, booksLocked = false
  useAppStore.getState().setRoute('sale')
})

it('shows the live drawer balance and the real backup status when the books are open', () => {
  render(<TopBar />)
  // 123450 piastres -> 1,234.50
  expect(screen.getByText('1,234.50')).toBeTruthy()
  // backup pill reflects the fetched status, not a hardcoded "ok"
  expect(screen.getByText('بيتحفظ:')).toBeTruthy()
})

it('disables the protected queries and hides the books figures while the books are locked', () => {
  useAppStore.getState().enterSalesOnly() // unlocked shell, booksLocked = true (sales-only)
  render(<TopBar />)
  // Both protected queries must be disabled so they cannot trigger the re-lock link.
  expect(hooks.drawer.mock.calls[0][1]).toMatchObject({ enabled: false })
  expect(hooks.backup.mock.calls[0][1]).toMatchObject({ enabled: false })
  // The drawer figure is private — not shown in sales-only mode.
  expect(screen.queryByText('1,234.50')).toBeNull()
})
