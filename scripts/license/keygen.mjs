// Generates the Ed25519 keypair used to mint and verify offline licenses. Pure generator is exported
// for tests; the CLI wrapper below only runs when this file is executed directly.
import { generateKeyPairSync } from 'node:crypto'
import { existsSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, isAbsolute, relative, resolve } from 'node:path'

export function generateLicenseKeypair() {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  return {
    publicKeyPem: publicKey.export({ type: 'spki', format: 'pem' }), // paste this into verify-key.ts
    privateKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }), // keep OUT of the repo
  }
}

function printUsage() {
  console.error('Usage: node scripts/license/keygen.mjs --out <path> [--force]')
}

function parseArgs(argv) {
  const args = {}
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--force') {
      args.force = true
      continue
    }
    if (argv[i].startsWith('--')) {
      args[argv[i].slice(2)] = argv[i + 1]
      i++
    }
  }
  return args
}

function repoRoot() {
  // this file lives at <repo>/scripts/license/keygen.mjs — two dirs up is the repo root
  return resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
}

function main() {
  const args = parseArgs(process.argv.slice(2))

  if (!args.out) {
    printUsage()
    process.exit(1)
  }

  const outPath = resolve(args.out)
  const root = repoRoot()
  // "inside the repo" = the relative path from root doesn't escape via '..' and isn't itself absolute
  // (relative() returns an absolute path when the two paths are on different Windows drives)
  const rel = relative(root, outPath)
  const withinRoot = rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))

  if (withinRoot) {
    console.error(
      `error: --out (${outPath}) resolves inside the repository (${root}). ` +
        'The private key must never enter the repo or git history — choose a path outside the project.',
    )
    process.exit(1)
  }

  if (existsSync(outPath) && !args.force) {
    console.error(`error: ${outPath} already exists; pass --force to overwrite.`)
    process.exit(1)
  }

  const { publicKeyPem, privateKeyPem } = generateLicenseKeypair()

  writeFileSync(outPath, privateKeyPem, { encoding: 'utf8', mode: 0o600 })

  console.error(
    'WARNING: store this private key securely; if lost, no future licenses can be minted; never commit it.',
  )
  console.log('-- BEGIN LICENSE VERIFY PUBLIC KEY (paste into src/main/services/license/verify-key.ts) --')
  console.log(publicKeyPem)
  console.log('-- END LICENSE VERIFY PUBLIC KEY --')
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main()
