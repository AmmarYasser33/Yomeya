// @vitest-environment jsdom
import { it, expect, beforeEach, vi } from 'vitest'
import { lockBooks, revokeMainSession } from '../../../src/renderer/lib/session'
import { useAppStore } from '../../../src/renderer/stores/root'

beforeEach(() => {
  useAppStore.setState({ lockState: 'unlocked', booksLocked: false, route: 'sale', activeSettingsSection: 'shop' })
})

function lockClient(hasPin: () => Promise<{ hasPin: boolean }>) {
  const mutate = vi.fn().mockResolvedValue(undefined)
  return { mutate, client: { settings: { lock: { mutate }, hasPin: { query: vi.fn(hasPin) } } } }
}

it('lockBooks revokes the Main session, then flips renderer state to locked', async () => {
  const { mutate, client } = lockClient(async () => ({ hasPin: true }))
  await lockBooks(client)
  expect(mutate).toHaveBeenCalledOnce()
  expect(useAppStore.getState().lockState).toBe('locked')
  expect(useAppStore.getState().booksLocked).toBe(true)
})

it('lockBooks with no PIN set opens PIN setup instead of a lock screen nothing can open', async () => {
  // With no PIN stored, settings.unlock rejects every entry — locking here stranded the owner.
  const { mutate, client } = lockClient(async () => ({ hasPin: false }))
  await lockBooks(client)
  expect(mutate).not.toHaveBeenCalled()
  const s = useAppStore.getState()
  expect(s.lockState).toBe('unlocked')
  expect(s.booksLocked).toBe(false)
  expect(s.route).toBe('settings')
  expect(s.activeSettingsSection).toBe('security')
})

it('lockBooks with no PIN clears a stale books-locked flag', async () => {
  // Without a PIN nothing can be locked, so a leftover flag would only hide the top-bar figures and
  // keep lock icons on the nav for the rest of the session.
  useAppStore.setState({ booksLocked: true })
  const { client } = lockClient(async () => ({ hasPin: false }))
  await lockBooks(client)
  expect(useAppStore.getState().booksLocked).toBe(false)
})

it('lockBooks still locks when it cannot tell whether a PIN exists', async () => {
  // Fail closed: refusing to lock could leave the books open while the owner believes them shut.
  const { mutate, client } = lockClient(async () => { throw new Error('bridge down') })
  await lockBooks(client)
  expect(mutate).toHaveBeenCalledOnce()
  expect(useAppStore.getState().lockState).toBe('locked')
  expect(useAppStore.getState().route).toBe('sale')
})

it('revokeMainSession swallows a missing/throwing bridge and never changes UI state', async () => {
  const mutate = vi.fn().mockRejectedValue(new Error('no bridge'))
  await revokeMainSession({ settings: { lock: { mutate } } })
  expect(mutate).toHaveBeenCalledOnce()
  expect(useAppStore.getState().lockState).toBe('unlocked')
})
