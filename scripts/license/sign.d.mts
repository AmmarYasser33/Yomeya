export function signLicenseFile(
  privateKeyPem: string,
  payload: { fingerprint: string; expiresAt: number | null; licenseId: string; issuedAt: number },
): string

export function parseExpires(raw: string): number | null

export function isFullFingerprint(raw: unknown): boolean
