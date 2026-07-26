// @vitest-environment jsdom
import { render, screen, fireEvent } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

// Restore overwrites the live book, so it is the one settings action kept off the benign row and put
// behind a deliberate pick. With nothing to restore it must be unreachable, not merely quiet.

const statusData = vi.hoisted(() => ({ data: { pillStatus: 'ok', lastTime: '10:42م', pending: 0 } as unknown, refetch: vi.fn() }))
const listData = vi.hoisted(() => ({ data: [] as unknown[], refetch: vi.fn() }))
const snapshotMutate = vi.hoisted(() => vi.fn())
const drillMutate = vi.hoisted(() => vi.fn())

vi.mock('../../../../src/renderer/lib/trpc', () => ({
  trpc: {
    backup: {
      status: { useQuery: () => statusData },
      listSnapshots: { useQuery: () => listData },
      snapshotNow: { useMutation: () => ({ mutate: snapshotMutate, isPending: false }) },
      drill: { useMutation: () => ({ mutate: drillMutate, isPending: false }) },
      restore: { useMutation: () => ({ mutateAsync: vi.fn(), isPending: false }) },
    },
  },
}))

import { BackupPanel } from '../../../../src/renderer/screens/settings/panels/BackupPanel'
import { t } from '../../../../src/renderer/i18n'

const SNAPSHOT = {
  path: 'C:/backups/yomeya-2026-07-26.db',
  manifest: { schemaVersion: 1, lastInvoiceNo: 12, invoiceCount: 12, lastCloseDate: '2026-07-25', createdAt: 1_780_000_000_000 },
}

function button(name: string): HTMLButtonElement {
  return screen.getByRole('button', { name }) as HTMLButtonElement
}

beforeEach(() => {
  statusData.data = { pillStatus: 'ok', lastTime: '10:42م', pending: 0 }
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

it('lists all three destinations with the last local copy time', () => {
  render(<BackupPanel />)
  expect(screen.getByText(t('backup.destLocal'))).toBeTruthy()
  expect(screen.getByText(t('backup.destUsb'))).toBeTruthy()
  expect(screen.getByText(t('backup.destDrive'))).toBeTruthy()
  expect(screen.getByText('10:42م')).toBeTruthy()
})

it('says so plainly when no copy has been taken yet', () => {
  statusData.data = { pillStatus: 'stale', lastTime: null, pending: 0 }
  render(<BackupPanel />)
  expect(screen.getByText(t('backup.noBackupYet'))).toBeTruthy()
})

it('flags pending Drive uploads in amber, never as an error', () => {
  statusData.data = { pillStatus: 'syncing', lastTime: '10:42م', pending: 3 }
  render(<BackupPanel />)
  expect(screen.getByText('3')).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
})

it('takes a copy on demand', () => {
  render(<BackupPanel />)
  fireEvent.click(button(t('backup.snapshotNow')))
  expect(snapshotMutate).toHaveBeenCalledOnce()
})
