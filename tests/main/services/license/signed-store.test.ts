// tests/main/services/license/signed-store.test.ts
// makeSafeStorageSignedStore is NOT tested here — it needs Electron's safeStorage, which is
// unavailable under the Node test runner (same reasoning as makeSafeStorageStore in store.test.ts);
// it is only exercised via prod wiring.
import { it, expect } from 'vitest'
import { makeMemorySignedStore } from '../../../../src/main/services/license/store'

it('get on a missing key returns null', () => {
  const s = makeMemorySignedStore()
  expect(s.get('missing')).toBeNull()
})

it('set then get round-trips', () => {
  const s = makeMemorySignedStore()
  s.set('k', 'v')
  expect(s.get('k')).toBe('v')
})

it('independent instances do not share state', () => {
  const a = makeMemorySignedStore()
  const b = makeMemorySignedStore()
  a.set('k', 'v')
  expect(b.get('k')).toBeNull()
})
