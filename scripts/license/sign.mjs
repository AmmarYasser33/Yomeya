// Mints a signed offline license file for one customer device. Pure function is exported for tests;
// the CLI wrapper below only runs when this file is executed directly (`node scripts/license/sign.mjs`).
import { createPrivateKey, sign } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

export function signLicenseFile(privateKeyPem, { fingerprint, expiresAt, licenseId, issuedAt }) {
  const payload = { fingerprint, expiresAt, licenseId, issuedAt }
  // fixed key order — must byte-match the verifier's canonical() in src/main/services/license/verify.ts
  const canon = JSON.stringify({
    fingerprint: payload.fingerprint,
    expiresAt: payload.expiresAt,
    licenseId: payload.licenseId,
    issuedAt: payload.issuedAt,
  })
  const signatureB64 = sign(null, Buffer.from(canon), createPrivateKey(privateKeyPem)).toString('base64')
  return JSON.stringify({ payload, signatureB64 })
}

// A real fingerprint is sha256().digest('hex') — always exactly 64 lowercase hex characters. The
// verifier compares it byte-for-byte, so anything else (most often the short dashed code shown
// on-screen, or an uppercased paste) mints a licence that can never activate. Refuse it here rather
// than after a round-trip with a shop owner who then cannot use their app.
export function isFullFingerprint(raw) {
  return typeof raw === 'string' && /^[0-9a-f]{64}$/.test(raw)
}

export function parseExpires(raw) {
  if (raw === 'never') return null
  const n = Number(raw)
  if (!Number.isFinite(n)) throw new Error(`invalid --expires "${raw}" (use a unix-ms number or "never")`)
  return n
}

function printUsage() {
  console.error(
    'Usage: node scripts/license/sign.mjs --key <private-key-pem-path> --fingerprint <64-hex> ' +
      '[--expires never|<ms>] [--license-id <id>]',
  )
}

function parseArgs(argv) {
  const args = {}
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      args[argv[i].slice(2)] = argv[i + 1]
      i++
    }
  }
  return args
}

function main() {
  const args = parseArgs(process.argv.slice(2))

  if (!args.key || !args.fingerprint) {
    printUsage()
    process.exit(1)
  }

  if (!isFullFingerprint(args.fingerprint)) {
    console.error(
      `error: --fingerprint "${args.fingerprint}" is not a device fingerprint. Expected 64 lowercase ` +
        'hex characters, as copied by "انسخ رقم الجهاز" in Settings. The short dashed code shown ' +
        'on-screen is a display form and will mint a licence that can never activate.',
    )
    process.exit(1)
  }

  let privateKeyPem
  try {
    privateKeyPem = readFileSync(resolve(args.key), 'utf8')
  } catch (err) {
    console.error(`error: could not read private key at ${args.key}: ${err.message}`)
    process.exit(1)
  }

  let expiresAt
  try {
    expiresAt = args.expires === undefined ? null : parseExpires(args.expires)
  } catch (err) {
    console.error(`error: ${err.message}`)
    process.exit(1)
  }
  const licenseId = args['license-id'] ?? `L-${Date.now()}`
  const issuedAt = Date.now()

  const file = signLicenseFile(privateKeyPem, { fingerprint: args.fingerprint, expiresAt, licenseId, issuedAt })
  process.stdout.write(file + '\n')
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main()
