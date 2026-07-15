import { it, expect } from 'vitest'
import { generateKeyPairSync } from 'node:crypto'
import { signLicenseFile, parseExpires } from '../../../../scripts/license/sign.mjs'
import { generateLicenseKeypair } from '../../../../scripts/license/keygen.mjs'
import { verifyLicense } from '../../../../src/main/services/license/verify'

const FP = 'device-fp'

it('signs a license file that round-trips through the real verifier', () => {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  const publicPem = publicKey.export({ type: 'spki', format: 'pem' }) as string
  const privatePem = privateKey.export({ type: 'pkcs8', format: 'pem' }) as string

  const file = signLicenseFile(privatePem, { fingerprint: FP, expiresAt: null, licenseId: 'L1', issuedAt: 0 })
  const signed = JSON.parse(file)

  expect(verifyLicense(signed, FP, publicPem, Date.now())).toEqual({ valid: true, payload: signed.payload })
})

it('rejects verification against a different device fingerprint', () => {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  const publicPem = publicKey.export({ type: 'spki', format: 'pem' }) as string
  const privatePem = privateKey.export({ type: 'pkcs8', format: 'pem' }) as string

  const file = signLicenseFile(privatePem, { fingerprint: FP, expiresAt: null, licenseId: 'L1', issuedAt: 0 })
  const signed = JSON.parse(file)

  expect(verifyLicense(signed, 'OTHER-DEVICE', publicPem, Date.now())).toEqual({ valid: false, reason: 'fingerprint' })
})

it('rejects verification once the license has expired', () => {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  const publicPem = publicKey.export({ type: 'spki', format: 'pem' }) as string
  const privatePem = privateKey.export({ type: 'pkcs8', format: 'pem' }) as string

  const file = signLicenseFile(privatePem, { fingerprint: FP, expiresAt: 1000, licenseId: 'L1', issuedAt: 0 })
  const signed = JSON.parse(file)

  expect(verifyLicense(signed, FP, publicPem, 2000)).toEqual({ valid: false, reason: 'expired' })
})

it('produces a usable keypair from generateLicenseKeypair', () => {
  const { publicKeyPem, privateKeyPem } = generateLicenseKeypair()

  const file = signLicenseFile(privateKeyPem, { fingerprint: FP, expiresAt: null, licenseId: 'L1', issuedAt: 0 })
  const signed = JSON.parse(file)

  expect(verifyLicense(signed, FP, publicKeyPem, Date.now())).toEqual({ valid: true, payload: signed.payload })
})

it('parseExpires treats "never" as permanent (no expiry)', () => {
  expect(parseExpires('never')).toBe(null)
})

it('parseExpires parses a numeric unix-ms string', () => {
  expect(parseExpires('1700000000000')).toBe(1700000000000)
})

it('parseExpires rejects a non-numeric, non-"never" value instead of silently minting a permanent license', () => {
  expect(() => parseExpires('nope')).toThrow()
})
