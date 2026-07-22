// @vitest-environment jsdom
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

const check = vi.fn().mockResolvedValue({ state: 'available', version: '2.0.0' })
const download = vi.fn().mockResolvedValue({ state: 'downloaded', version: '2.0.0' })
const install = vi.fn().mockResolvedValue({ ok: true })

// Distinct spies for the two call shapes so a test can prove the panel uses fire-and-forget
// `mutate` (TanStack captures the rejection in hook state) rather than the floating `mutateAsync`.
const checkMutate = vi.hoisted(() => vi.fn())
const checkMutateAsync = vi.hoisted(() => vi.fn())
const downloadMutate = vi.hoisted(() => vi.fn())
const installMutate = vi.hoisted(() => vi.fn())

const statusData = vi.hoisted(() => ({
  data: { state: 'idle' } as { state: string; version?: string; progress?: number; error?: string },
}))
const statusInvalidate = vi.hoisted(() => vi.fn())
const mutErr = vi.hoisted(
  () => ({ check: null, download: null, install: null }) as { check: unknown; download: unknown; install: unknown },
)

vi.mock('../../../../src/renderer/lib/trpc', () => ({
  trpc: {
    useUtils: () => ({
      updater: { status: { invalidate: statusInvalidate } },
    }),
    updater: {
      status: { useQuery: () => statusData },
      check: {
        useMutation: (opts?: { onSuccess?: () => void }) => {
          checkMutate.mockImplementation(() => { void check().then(() => opts?.onSuccess?.()) })
          checkMutateAsync.mockImplementation(async () => { const r = await check(); opts?.onSuccess?.(); return r })
          return { error: mutErr.check, mutate: checkMutate, mutateAsync: checkMutateAsync }
        },
      },
      download: {
        useMutation: (opts?: { onSuccess?: () => void }) => {
          downloadMutate.mockImplementation(() => { void download().then(() => opts?.onSuccess?.()) })
          return { isPending: false, error: mutErr.download, mutate: downloadMutate, mutateAsync: download }
        },
      },
      install: {
        useMutation: () => {
          installMutate.mockImplementation(() => { void install() })
          return { error: mutErr.install, mutate: installMutate, mutateAsync: install }
        },
      },
    },
  },
}))

import { UpdatePanel, updatePollInterval } from '../../../../src/renderer/screens/settings/panels/UpdatePanel'

beforeEach(() => {
  statusData.data = { state: 'idle' }
  mutErr.check = null
  mutErr.download = null
  mutErr.install = null
  statusInvalidate.mockClear()
  check.mockClear()
  download.mockClear()
  install.mockClear()
  checkMutate.mockClear()
  checkMutateAsync.mockClear()
  downloadMutate.mockClear()
  installMutate.mockClear()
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

it('clicking check fires the fire-and-forget mutate, never the floating mutateAsync', () => {
  render(<UpdatePanel />)
  fireEvent.click(screen.getByText('افحص التحديثات'))
  expect(checkMutate).toHaveBeenCalledOnce()
  expect(checkMutateAsync).not.toHaveBeenCalled()
})

it('surfaces a client-side mutation failure inline as a localized status line', () => {
  mutErr.check = { data: { app: { code: 'INTERNAL', messageKey: 'updater.state_error' } } }
  render(<UpdatePanel />)
  const line = screen.getByRole('status')
  expect(line.textContent).toContain('مش قادرين نفحص دلوقتي')
})

it('updatePollInterval polls while downloading or while the download mutation is pending', () => {
  expect(updatePollInterval('downloading', false)).toBe(500)
  expect(updatePollInterval('available', true)).toBe(500)
  expect(updatePollInterval('available', false)).toBe(false)
  expect(updatePollInterval('idle', false)).toBe(false)
})
