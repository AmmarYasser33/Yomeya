import { it, expect, vi } from 'vitest'
import { unlockWithPin } from '../../../src/renderer/app/LockScreen'

// The lock screen must verify the PIN against Main (settings.unlock), which mints the session token.
// Before this fix the screen called the local unlock() unconditionally and never reached the server —
// so no token was ever issued and every protected ("books") call failed with auth.locked.

it('returns true and forwards the PIN when settings.unlock resolves', async () => {
  const mutate = vi.fn().mockResolvedValue({ token: 't0ken' })
  const client = { settings: { unlock: { mutate } } }
  expect(await unlockWithPin(client, '1234')).toBe(true)
  expect(mutate).toHaveBeenCalledWith({ pin: '1234' })
})

it('returns false when settings.unlock rejects (wrong PIN or active lockout)', async () => {
  const mutate = vi.fn().mockRejectedValue(new Error('auth.locked'))
  const client = { settings: { unlock: { mutate } } }
  expect(await unlockWithPin(client, '0000')).toBe(false)
})
