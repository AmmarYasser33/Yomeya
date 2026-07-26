// @vitest-environment jsdom
import { render, screen, fireEvent } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

// The lock door must never open onto a screen the owner cannot leave: settings.unlock rejects while no
// PIN is stored, so «اقفل الدفاتر دلوقتي» only exists once there is a PIN to unlock with.

const hasPinData = vi.hoisted(() => ({ data: { hasPin: false } as { hasPin: boolean } | undefined }))
const setPinMutate = vi.hoisted(() => vi.fn())
const hasPinInvalidate = vi.hoisted(() => vi.fn())
const lockBooksSpy = vi.hoisted(() => vi.fn())

vi.mock('../../../../src/renderer/lib/trpc', () => ({
  trpc: {
    useUtils: () => ({ settings: { hasPin: { invalidate: hasPinInvalidate } } }),
    settings: {
      hasPin: { useQuery: () => hasPinData },
      setPin: { useMutation: () => ({ mutate: setPinMutate, isPending: false, isSuccess: false }) },
    },
  },
}))

vi.mock('../../../../src/renderer/lib/session', () => ({
  lockBooks: lockBooksSpy,
  revokeMainSession: vi.fn(),
}))

import { PinPanel } from '../../../../src/renderer/app/settings/PinPanel'
import { t } from '../../../../src/renderer/i18n'

beforeEach(() => {
  hasPinData.data = { hasPin: false }
  setPinMutate.mockClear()
  lockBooksSpy.mockClear()
})

it('hides the lock action while no PIN exists', () => {
  render(<PinPanel />)
  expect(screen.queryByRole('button', { name: t('settings.lockBooks.title') })).toBeNull()
})

it('offers the lock action once a PIN is stored', () => {
  hasPinData.data = { hasPin: true }
  render(<PinPanel />)
  expect(screen.getByRole('button', { name: t('settings.lockBooks.title') })).toBeTruthy()
})

it('locks through the session helper, which revokes the Main-side token first', () => {
  hasPinData.data = { hasPin: true }
  render(<PinPanel />)
  fireEvent.click(screen.getByRole('button', { name: t('settings.lockBooks.title') }))
  expect(lockBooksSpy).toHaveBeenCalledOnce()
})

it('stays hidden while the PIN state is still loading', () => {
  hasPinData.data = undefined
  render(<PinPanel />)
  expect(screen.queryByRole('button', { name: t('settings.lockBooks.title') })).toBeNull()
})

it('takes only four digits for the PIN and keeps the save action disabled until then', () => {
  render(<PinPanel />)
  const save = screen.getByRole('button', { name: t('settings.pin.set') }) as HTMLButtonElement
  expect(save.disabled).toBe(true)
  const field = screen.getByLabelText(t('settings.pin.newPin'))
  fireEvent.change(field, { target: { value: '12ab34567' } })
  expect((field as HTMLInputElement).value).toBe('1234')
  fireEvent.click(screen.getByRole('button', { name: t('settings.pin.set') }))
  expect(setPinMutate).toHaveBeenCalledWith({ pin: '1234' })
})
