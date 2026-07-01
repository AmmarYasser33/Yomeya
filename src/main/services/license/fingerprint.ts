import { createHash } from 'crypto'

export type FingerprintDeps = {
  machineId: () => string
  macAddresses: () => string[]
  volumeSerial: () => string
}

export function deriveFingerprint(deps: FingerprintDeps): string {
  let mid = ''
  try { mid = deps.machineId() } catch { mid = '' }
  const material = mid && mid.length > 0
    ? `mid:${mid}`
    : `fallback:${deps.macAddresses().join(',')}:${deps.volumeSerial()}`
  return createHash('sha256').update(material).digest('hex')
}
