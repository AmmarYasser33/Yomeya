// @vitest-environment jsdom
import { render, screen, fireEvent, act } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

// Restore overwrites the live book, so it is the one settings action kept off the benign row and put
// behind a deliberate pick. With nothing to restore it must be unreachable, not merely quiet.

const statusData = vi.hoisted(() => ({ data: { pillStatus: 'ok', lastTime: '10:42م' } as unknown, refetch: vi.fn() }))
const listData = vi.hoisted(() => ({ data: [] as unknown[], refetch: vi.fn() }))
const snapshotMutate = vi.hoisted(() => vi.fn())
const snapshotOpts = vi.hoisted(() => ({ current: null as null | { onSuccess?: (r: unknown) => void } }))
const drillMutate = vi.hoisted(() => vi.fn())

vi.mock('../../../../src/renderer/lib/trpc', () => ({
  trpc: {
    backup: {
      status: { useQuery: () => statusData },
      listSnapshots: { useQuery: () => listData },
      snapshotNow: {
        useMutation: (opts: { onSuccess?: (r: unknown) => void }) => {
          snapshotOpts.current = opts
          return { mutate: snapshotMutate, isPending: false }
        },
      },
      drill: { useMutation: () => ({ mutate: drillMutate, isPending: false }) },
      restore: { useMutation: () => ({ mutateAsync: vi.fn(), isPending: false }) },
    },
  },
}))

import { BackupPanel, snapshotToast } from '../../../../src/renderer/screens/settings/panels/BackupPanel'
import { t } from '../../../../src/renderer/i18n'

const SNAPSHOT = {
  path: 'C:/backups/yomeya-2026-07-26.db',
  manifest: { schemaVersion: 1, lastInvoiceNo: 12, invoiceCount: 12, lastCloseDate: '2026-07-25', createdAt: 1_780_000_000_000 },
}

function button(name: string): HTMLButtonElement {
  return screen.getByRole('button', { name }) as HTMLButtonElement
}

beforeEach(() => {
  statusData.data = { pillStatus: 'ok', lastTime: '10:42م' }
  listData.data = []
  snapshotMutate.mockClear()
  drillMutate.mockClear()
})

it('keeps restore and the drill unreachable while there is nothing to restore', () => {
  render(<BackupPanel />)
  expect(button(t('backup.restoreOpen')).disabled).toBe(true)
  expect(button(t('backup.restoreDrill')).disabled).toBe(true)
  // Taking the first copy is always available — that is the way out of the empty state.
  expect(button(t('backup.snapshotNow')).disabled).toBe(false)
  expect(screen.getByText(t('backup.emptyHint'))).toBeTruthy()
})

it('opens restore and the drill once a snapshot exists', () => {
  listData.data = [SNAPSHOT]
  render(<BackupPanel />)
  expect(button(t('backup.restoreOpen')).disabled).toBe(false)
  expect(button(t('backup.restoreDrill')).disabled).toBe(false)
  expect(screen.queryByText(t('backup.emptyHint'))).toBeNull()
})

it('states the cost of restoring next to the action', () => {
  listData.data = [SNAPSHOT]
  render(<BackupPanel />)
  expect(screen.getByText(t('backup.restoreCaution'))).toBeTruthy()
})

it('lists both destinations with the last local copy time', () => {
  render(<BackupPanel />)
  expect(screen.getByText(t('backup.destLocal'))).toBeTruthy()
  expect(screen.getByText(t('backup.destUsb'))).toBeTruthy()
  expect(screen.getByText('10:42م')).toBeTruthy()
})

it('names no destination the app cannot actually write to', () => {
  // The cloud row promised an off-device copy that never happens without credentials the shop does
  // not have. A destination the owner can rely on is the only kind worth listing.
  render(<BackupPanel />)
  expect(screen.queryByText(/Google Drive/)).toBeNull()
})

it('says so plainly when no copy has been taken yet', () => {
  statusData.data = { pillStatus: 'stale', lastTime: null }
  render(<BackupPanel />)
  expect(screen.getByText(t('backup.noBackupYet'))).toBeTruthy()
})

it('takes a copy on demand', () => {
  render(<BackupPanel />)
  fireEvent.click(button(t('backup.snapshotNow')))
  expect(snapshotMutate).toHaveBeenCalledOnce()
})

it('shows when a copy last reached a stick, and says so when none ever has', () => {
  statusData.data = { pillStatus: 'ok', lastTime: '10:42م', lastUsb: 1, lastUsbTime: '9:15م' }
  const { unmount } = render(<BackupPanel />)
  expect(screen.getByText('9:15م')).toBeTruthy()
  unmount()
  statusData.data = { pillStatus: 'ok', lastTime: '10:42م', lastUsb: null, lastUsbTime: null }
  render(<BackupPanel />)
  expect(screen.getByText(t('backup.noUsbYet'))).toBeTruthy()
})

it('snapshotToast: only a copy that reached the stick is plain success', () => {
  expect(snapshotToast({ state: 'copied', path: 'E:/x.db' })).toEqual({ tone: 'success', msg: t('backup.snapshotDone') })
  expect(snapshotToast({ state: 'absent' })).toEqual({ tone: 'warn', msg: t('backup.snapshotLocalOnly') })
  expect(snapshotToast({ state: 'failed' })).toEqual({ tone: 'warn', msg: t('backup.snapshotUsbFailed') })
})

it('«خد نسخة دلوقتي» with no stick in says the copy is on this PC only', () => {
  render(<BackupPanel />)
  act(() => { snapshotOpts.current?.onSuccess?.({ local: 'C:/l.db', usb: { state: 'absent' } }) })
  expect(screen.getByText(t('backup.snapshotLocalOnly'))).toBeTruthy()
  expect(screen.queryByText(t('backup.snapshotDone'))).toBeNull()
})
