// @vitest-environment jsdom
import { render, waitFor } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

// No PIN stored means no PIN can open the lock screen. It has to notice and step aside — and it must
// never step aside while a PIN exists or while it cannot tell, or the lock would stop locking.
const hasPin = vi.hoisted(() => vi.fn())
vi.mock('../../../src/renderer/lib/trpc', () => ({
  makeTrpcClient: () => ({
    settings: { hasPin: { query: hasPin }, unlock: { mutate: vi.fn() }, lock: { mutate: vi.fn() } },
  }),
}))

import { LockScreen } from '../../../src/renderer/app/LockScreen'
import { useAppStore } from '../../../src/renderer/stores/root'

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

beforeEach(() => {
  useAppStore.setState({ lockState: 'locked', booksLocked: true })
  hasPin.mockReset()
})

it('with no PIN stored, the lock screen steps aside', async () => {
  hasPin.mockResolvedValue({ hasPin: false })
  render(<LockScreen />)
  await waitFor(() => expect(useAppStore.getState().lockState).toBe('unlocked'))
  expect(useAppStore.getState().booksLocked).toBe(false)
})

it('stays up while a PIN exists', async () => {
  hasPin.mockResolvedValue({ hasPin: true })
  render(<LockScreen />)
  await waitFor(() => expect(hasPin).toHaveBeenCalledOnce())
  await settle()
  expect(useAppStore.getState().lockState).toBe('locked')
})

it('stays up when it cannot tell whether a PIN exists', async () => {
  hasPin.mockRejectedValue(new Error('bridge down'))
  render(<LockScreen />)
  await waitFor(() => expect(hasPin).toHaveBeenCalledOnce())
  await settle()
  expect(useAppStore.getState().lockState).toBe('locked')
})
