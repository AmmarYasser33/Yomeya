// tests/main/services/license/store.test.ts
import { it, expect } from 'vitest'
import { makeMemoryStore } from '../../../../src/main/services/license/store'
import type { SignedLicense } from '../../../../src/main/services/license/verify'

const lic: SignedLicense = { payload: { fingerprint: 'fp', expiresAt: null, licenseId: 'L1', issuedAt: 0 }, signatureB64: 'sig' }

it('reads back what it wrote and clears', () => {
  const s = makeMemoryStore()
  expect(s.read()).toBeNull()
  s.write(lic)
  expect(s.read()).toEqual(lic)
  s.clear()
  expect(s.read()).toBeNull()
})
