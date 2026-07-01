import { verify as edVerify, createPublicKey } from 'crypto'

export type LicensePayload = { fingerprint: string; expiresAt: number | null; licenseId: string; issuedAt: number }
export type SignedLicense = { payload: LicensePayload; signatureB64: string }
export type VerifyResult =
  | { valid: true; payload: LicensePayload }
  | { valid: false; reason: 'signature' | 'fingerprint' | 'expired' | 'malformed' }

function canonical(p: LicensePayload): string {
  // fixed key order so signer and verifier hash identical bytes
  return JSON.stringify({ fingerprint: p.fingerprint, expiresAt: p.expiresAt, licenseId: p.licenseId, issuedAt: p.issuedAt })
}

export function verifyLicense(signed: SignedLicense, currentFingerprint: string, verifyKeyPem: string, nowMs: number): VerifyResult {
  const p = signed?.payload
  if (!p || typeof p.fingerprint !== 'string' || typeof p.licenseId !== 'string' || typeof p.issuedAt !== 'number') {
    return { valid: false, reason: 'malformed' }
  }
  let ok = false
  try {
    const key = createPublicKey(verifyKeyPem)
    ok = edVerify(null, Buffer.from(canonical(p)), key, Buffer.from(signed.signatureB64, 'base64'))
  } catch {
    ok = false
  }
  if (!ok) return { valid: false, reason: 'signature' }
  if (p.fingerprint !== currentFingerprint) return { valid: false, reason: 'fingerprint' }
  if (p.expiresAt !== null && p.expiresAt < nowMs) return { valid: false, reason: 'expired' }
  return { valid: true, payload: p }
}
