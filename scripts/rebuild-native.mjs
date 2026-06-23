// Selects which native ABI better-sqlite3 is compiled for. The single
// build/Release/better_sqlite3.node can satisfy only one runtime at a time:
//   electron -> running / packaging the app (Electron's bundled Node ABI)
//   node     -> the vitest suite (the system Node that runs the tests)
// Both variants are fetched as prebuilt binaries, so no C++ toolchain is needed.
// A marker file records the current variant, making repeat runs a fast no-op
// (and offline-safe once the prebuilt is cached).
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const target = process.argv[2] === 'electron' ? 'electron' : 'node'
const at = (p) => fileURLToPath(new URL(p, import.meta.url))

const moduleDir = at('../node_modules/better-sqlite3/')
const prebuildInstall = at('../node_modules/prebuild-install/bin.js')
const marker = at('../node_modules/better-sqlite3/.abi-runtime')

if (existsSync(marker) && readFileSync(marker, 'utf8').trim() === target) {
  console.log(`better-sqlite3 already built for ${target}; nothing to do.`)
  process.exit(0)
}

const args = ['--arch', process.arch]
if (target === 'electron') {
  const electronVersion = JSON.parse(
    readFileSync(at('../node_modules/electron/package.json'), 'utf8'),
  ).version
  args.push('--runtime', 'electron', '--target', electronVersion)
}

execFileSync(process.execPath, [prebuildInstall, ...args], { cwd: moduleDir, stdio: 'inherit' })
writeFileSync(marker, target)
console.log(`\nbetter-sqlite3 now built for ${target}.`)
