// @vitest-environment jsdom
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

const check = vi.fn().mockResolvedValue({ state: 'available', version: '2.0.0' })
const download = vi.fn().mockResolvedValue({ state: 'downloaded', version: '2.0.0' })
const install = vi.fn().mockResolvedValue({ ok: true })

const statusData = vi.hoisted(() => ({
  data: { state: 'idle' } as { state: string; version?: string; progress?: number; error?: string },
}))
const statusInvalidate = vi.hoisted(() => vi.fn())

vi.mock('../../../../src/renderer/lib/trpc', () => ({
  trpc: {
    useUtils: () => ({
      updater: { status: { invalidate: statusInvalidate } },
    }),
    updater: {
      status: { useQuery: () => statusData },
      check: {
        useMutation: (opts?: { onSuccess?: () => void }) => ({
          mutateAsync: async () => {
            const r = await check()
            opts?.onSuccess?.()
            return r
          },
        }),
      },
      download: {
        useMutation: (opts?: { onSuccess?: () => void }) => ({
          isPending: false,
          mutateAsync: async () => {
            const r = await download()
            opts?.onSuccess?.()
            return r
          },
        }),
      },
      install: {
        useMutation: () => ({ mutateAsync: install }),
      },
    },
  },
}))

import { UpdatePanel, updatePollInterval } from '../../../../src/renderer/screens/settings/panels/UpdatePanel'

beforeEach(() => {
  statusData.data = { state: 'idle' }
  statusInvalidate.mockClear()
  check.mockClear()
  download.mockClear()
  install.mockClear()
})

it('renders the panel and checking for updates invalidates status (fixes the stale-status bug)', async () => {
  render(<UpdatePanel />)
  expect(screen.getByText('التحديثات')).toBeTruthy()
  fireEvent.click(screen.getByText('افحص التحديثات'))
  await waitFor(() => expect(check).toHaveBeenCalledOnce())
  expect(statusInvalidate).toHaveBeenCalled()
})

it('available state enables Download and fires the mutation; idle disables it', () => {
  const { rerender } = render(<UpdatePanel />)
  expect((screen.getByText('نزّل التحديث').closest('button') as HTMLButtonElement).disabled).toBe(true)

  statusData.data = { state: 'available', version: '2.0.0' }
  rerender(<UpdatePanel />)
  const downloadBtn = screen.getByText('نزّل التحديث').closest('button') as HTMLButtonElement
  expect(downloadBtn.disabled).toBe(false)
  fireEvent.click(downloadBtn)
  expect(download).toHaveBeenCalled()
})

it('downloaded state enables Install', () => {
  statusData.data = { state: 'downloaded', version: '2.0.0' }
  render(<UpdatePanel />)
  const installBtn = screen.getByText('ركّب لما تقفل البرنامج').closest('button') as HTMLButtonElement
  expect(installBtn.disabled).toBe(false)
})

it('downloading state shows progress', () => {
  statusData.data = { state: 'downloading', version: '2.0.0', progress: 42 }
  render(<UpdatePanel />)
  expect(screen.getByText('42%')).toBeTruthy()
})

it('updatePollInterval polls while downloading or while the download mutation is pending', () => {
  expect(updatePollInterval('downloading', false)).toBe(500)
  expect(updatePollInterval('available', true)).toBe(500)
  expect(updatePollInterval('available', false)).toBe(false)
  expect(updatePollInterval('idle', false)).toBe(false)
})
