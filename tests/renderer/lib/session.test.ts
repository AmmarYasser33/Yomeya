// @vitest-environment jsdom
import { it, expect, beforeEach, vi } from 'vitest'
import { lockBooks, revokeMainSession } from '../../../src/renderer/lib/session'
import { useAppStore } from '../../../src/renderer/stores/root'

beforeEach(() => {
  useAppStore.setState({ lockState: 'unlocked', booksLocked: false })
})

it('lockBooks revokes the Main session, then flips renderer state to locked', async () => {
  const mutate = vi.fn().mockResolvedValue(undefined)
  await lockBooks({ settings: { lock: { mutate } } })
  expect(mutate).toHaveBeenCalledOnce()
  expect(useAppStore.getState().lockState).toBe('locked')
  expect(useAppStore.getState().booksLocked).toBe(true)
})

it('revokeMainSession swallows a missing/throwing bridge and never changes UI state', async () => {
  const mutate = vi.fn().mockRejectedValue(new Error('no bridge'))
  await revokeMainSession({ settings: { lock: { mutate } } })
  expect(mutate).toHaveBeenCalledOnce()
  expect(useAppStore.getState().lockState).toBe('unlocked')
})
