// tests/main/services/license/verify-key.test.ts
import { it, expect } from 'vitest'
import { createPublicKey } from 'crypto'
import { VERIFY_KEY_PEM } from '../../../../src/main/services/license/verify-key'

it('is a valid public key', () => {
  expect(() => createPublicKey(VERIFY_KEY_PEM)).not.toThrow()
})
