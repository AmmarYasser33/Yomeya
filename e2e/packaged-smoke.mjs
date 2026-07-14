// Packaged-boot smoke — the real integration gate. Launches the INSTALLED app
// (dist/win-unpacked/Yomeya.exe), not out/main/index.js, against a FRESH user-data-dir. Every other
// e2e launches out/main/index.js with cwd = repo root, so none of them can catch the two highest-risk
// packaging bugs: (1) the drizzle/ migrations folder being unreachable inside the asar, and (2) the
// better-sqlite3 .node binary not being unpacked — both ONLY manifest in the installed layout.
// Asserts the window mounts, the tRPC bridge is available, and a real inventory.createItem ->
// pos.saveSale round-trip persists over the bridge — which only succeeds if the DB migrated from the
// asar and the native binary loaded (if either failed, boot would fail before the write, not during it).
// NOTE: the packaged app has no first-run bypass — a fresh user-data-dir means the FirstRunWizard
// mounts. That's fine: the write below goes over the tRPC bridge directly, not the UI.
// Requires dist/win-unpacked/Yomeya.exe (produced by `npm run pack:dir` — NOT run by this script):
//   node e2e/packaged-smoke.mjs
import { _electron as electron } from 'playwright'
import { mkdtempSync, rmSync, existsSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const EXE = 'dist/win-unpacked/Yomeya.exe'

const fail = (msg) => {
  console.error(`PACKAGED SMOKE FAIL: ${msg}`)
  process.exit(1)
}

if (!existsSync(EXE)) {
  console.error(`PACKAGED SMOKE FAIL: ${EXE} not found — run "npm run pack:dir" first`)
  process.exit(1)
}

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE // VS Code sets this; it makes Electron run as plain Node

const userDataDir = mkdtempSync(join(tmpdir(), 'yomeya-packaged-')) // fresh DB → migrations run from scratch
const app = await electron.launch({ executablePath: EXE, args: [`--user-data-dir=${userDataDir}`], env })

const errors = []
app.process().stderr?.on('data', (d) => {
  const s = String(d)
  // Chromium GPU-process compositor warnings are environment noise (headless / VM / no GPU)
  // and say nothing about whether the app booted — ignore them so they don't mask a real failure.
  if (/ERROR:gpu[\\/]|GPU state invalid|command_buffer/i.test(s)) return
  if (/preload|error/i.test(s)) errors.push(`[main stderr] ${s.trim()}`)
})

const win = await app.firstWindow()
win.on('console', (m) => {
  if (m.type() === 'error') errors.push(`[console] ${m.text()}`)
})
win.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`))

await win.waitForLoadState('domcontentloaded')

let rootChildren = 0
try {
  await win.waitForFunction(
    () => (document.getElementById('root')?.childElementCount ?? 0) > 0,
    { timeout: 15000 },
  )
  rootChildren = await win.evaluate(() => document.getElementById('root').childElementCount)
} catch {
  // leave rootChildren at 0 — reported below
}

let bridgeAvailable = false
try {
  await win.waitForFunction(() => globalThis.electronTRPC != null, { timeout: 15000 })
  bridgeAvailable = true
} catch {
  // leave false — reported below
}

// Real write+read over the preload bridge: only succeeds if the DB migrated from the asar and the
// native better-sqlite3 binary loaded. A fresh user-data-dir has no PIN configured, so protected
// procedures are open — the same fresh-DB precondition e2e/plan3.mjs and e2e/sale.mjs already rely on.
const ipc = (path, type, input) =>
  win.evaluate(
    ({ path, type, input }) =>
      new Promise((resolve, reject) => {
        const bridge = globalThis.electronTRPC
        if (!bridge) return reject(new Error('electronTRPC global missing'))
        const id = (globalThis.__pkgId = (globalThis.__pkgId || 0) + 1)
        bridge.onMessage((res) => {
          if (!res || res.id !== id) return
          if (res.error) reject(new Error(`${path}: ${JSON.stringify(res.error.json ?? res.error)}`))
          else resolve(res.result.data.json)
        })
        bridge.sendMessage({ method: 'request', operation: { id, type, path, input: input === undefined ? undefined : { json: input } } })
        setTimeout(() => reject(new Error(`${path} timed out`)), 8000)
      }),
    { path, type, input },
  )

let createdItem = null
let saleResult = null
let writeError = null
if (bridgeAvailable) {
  try {
    createdItem = await ipc('inventory.createItem', 'mutation', {
      name: 'صنف تجربة', unit: 'قطعة', price: 5000, costAvg: 3000, qty: 5,
    })
    saleResult = await ipc('pos.saveSale', 'mutation', {
      branchId: 1, lines: [{ itemId: createdItem.id, qty: 1, unitPrice: 5000 }], paidCash: 5000, onCredit: 0,
    })
  } catch (e) {
    writeError = String(e)
  }
}

await app.close()
try { rmSync(userDataDir, { recursive: true, force: true }) } catch { /* best-effort cleanup */ }

console.log(`exe: ${EXE}`)
console.log(`#root children: ${rootChildren}`)
console.log(`bridge available: ${bridgeAvailable}`)
console.log(`inventory.createItem ->`, JSON.stringify(createdItem))
console.log(`pos.saveSale ->`, JSON.stringify(saleResult))
if (writeError) console.log(`write error: ${writeError}`)
console.log(`errors (${errors.length}):`)
for (const e of errors) console.log(`  - ${e}`)

if (rootChildren === 0) fail('renderer did not mount (#root is empty — white screen)')
if (!bridgeAvailable) fail('electronTRPC bridge never became available')
if (writeError) fail(`inventory.createItem/pos.saveSale round-trip failed: ${writeError}`)
if (!createdItem || typeof createdItem.id !== 'number')
  fail(`inventory.createItem did not return a numeric id: ${JSON.stringify(createdItem)}`)
if (!saleResult || !saleResult.invoice || typeof saleResult.invoice.id !== 'number')
  fail(`pos.saveSale did not resolve with a persisted invoice: ${JSON.stringify(saleResult)}`)
if (errors.length > 0) fail('renderer/preload reported errors')

console.log('PACKAGED SMOKE PASS')
process.exit(0)
