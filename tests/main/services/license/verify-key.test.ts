// tests/main/services/license/verify-key.test.ts
import { it, expect } from 'vitest'
import { createPublicKey } from 'crypto'
import { VERIFY_KEY_PEM } from '../../../../src/main/services/license/verify-key'

it('is a valid public key', () => {
  expect(() => createPublicKey(VERIFY_KEY_PEM)).not.toThrow()
})

it('is a public Ed25519 key, never a private one', () => {
  // The key is pasted in by hand at release. A slip that pastes the signing key instead would ship
  // the ability to mint licences inside every installer, and every other gate would stay green.
  const key = createPublicKey(VERIFY_KEY_PEM)
  expect(VERIFY_KEY_PEM.startsWith('-----BEGIN PUBLIC KEY-----')).toBe(true)
  expect(VERIFY_KEY_PEM).not.toContain('PRIVATE KEY')
  expect(key.type).toBe('public')
  expect(key.asymmetricKeyType).toBe('ed25519')
})

it('is not the development placeholder', () => {
  // The key is baked into the installer, so a build that ships the placeholder can never accept a
  // real licence — every customer would be stuck on the trial with no way back but a reinstall.
  expect(VERIFY_KEY_PEM).not.toContain('MCowBQYDK2VwAyEAEugsG7bdW2EzxTaCWcJBqojqsV9SvBdh4dvLWVlEXZc=')
})
