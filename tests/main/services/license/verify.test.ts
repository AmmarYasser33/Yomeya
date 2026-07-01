import { it, expect } from 'vitest'
import { generateKeyPairSync, sign } from 'crypto'
import { deriveFingerprint } from '../../../../src/main/services/license/fingerprint'
import { verifyLicense, type LicensePayload, type SignedLicense } from '../../../../src/main/services/license/verify'

const { publicKey, privateKey } = generateKeyPairSync('ed25519')
const verifyKeyPem = publicKey.export({ type: 'spki', format: 'pem' }) as string

function signLicense(payload: LicensePayload): SignedLicense {
  // canonical JSON: keys serialized in a fixed order matching the verifier
  const canon = JSON.stringify({
    fingerprint: payload.fingerprint, expiresAt: payload.expiresAt,
    licenseId: payload.licenseId, issuedAt: payload.issuedAt,
  })
  const signatureB64 = sign(null, Buffer.from(canon), privateKey).toString('base64')
  return { payload, signatureB64 }
}

const fp = 'abc123'
const base: LicensePayload = { fingerprint: fp, expiresAt: null, licenseId: 'LIC-1', issuedAt: 0 }

it('derives a deterministic fingerprint from machine id', () => {
  const deps = { machineId: () => 'MID-1', macAddresses: () => ['aa'], volumeSerial: () => 'VOL' }
  expect(deriveFingerprint(deps)).toBe(deriveFingerprint(deps))
  expect(deriveFingerprint(deps)).toHaveLength(64) // sha256 hex
})

it('falls back to mac+volume when machine id is empty', () => {
  const a = deriveFingerprint({ machineId: () => '', macAddresses: () => ['aa', 'bb'], volumeSerial: () => 'V' })
  const b = deriveFingerprint({ machineId: () => '', macAddresses: () => ['aa', 'bb'], volumeSerial: () => 'V' })
  expect(a).toBe(b)
  expect(a).toHaveLength(64)
})

it('accepts a correctly signed, node-locked, unexpired license', () => {
  const r = verifyLicense(signLicense(base), fp, verifyKeyPem, 1000)
  expect(r.valid).toBe(true)
})

it('rejects a tampered payload (signature mismatch)', () => {
  const signed = signLicense(base)
  const tampered = { ...signed, payload: { ...signed.payload, licenseId: 'LIC-EVIL' } }
  const r = verifyLicense(tampered, fp, verifyKeyPem, 1000)
  expect(r).toEqual({ valid: false, reason: 'signature' })
})

it('rejects a license bound to a different device', () => {
  const r = verifyLicense(signLicense(base), 'OTHER-FP', verifyKeyPem, 1000)
  expect(r).toEqual({ valid: false, reason: 'fingerprint' })
})

it('rejects an expired license', () => {
  const r = verifyLicense(signLicense({ ...base, expiresAt: 500 }), fp, verifyKeyPem, 1000)
  expect(r).toEqual({ valid: false, reason: 'expired' })
})

it('verifies a license in well under 50ms', () => {
  const signed = signLicense(base)
  const start = performance.now()
  for (let i = 0; i < 20; i++) verifyLicense(signed, fp, verifyKeyPem, 1000)
  expect((performance.now() - start) / 20).toBeLessThan(50)
})
