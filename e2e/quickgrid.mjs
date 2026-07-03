// Proves the sale screen's quick grid ("top used" products) actually shows product tiles in the BUILT
// app. The grid was fed pos.searchItems({q:''}), which short-circuits an empty query to [] — so it was
// permanently empty no matter how many items existed. It now reads pos.quickItems (best-sellers, with
// an active-items fallback). Discriminator: with two items created, revisiting the sale screen shows
// their tiles — pre-fix the grid stayed empty even then.
// Run after `npm run build` with the Electron-ABI binary (`npm run rebuild:electron`):
//   node e2e/quickgrid.mjs
import { _electron as electron } from 'playwright'
import { passFirstRun } from './_first-run.mjs'
import { mkdtempSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
const fail = (msg) => { console.error(`QUICKGRID E2E FAIL: ${msg}`); process.exit(1) }

const A = 'شاي'
const B = 'سكر'
const NAV_SALE = 'البيع'        // nav.sale
const NAV_OTHER = 'دفتر العملاء' // nav.customers (somewhere to navigate away to, forcing a remount)

const userDataDir = mkdtempSync(join(tmpdir(), 'yomeya-qg-'))
const app = await electron.launch({ args: ['out/main/index.js', `--user-data-dir=${userDataDir}`], env })
const errors = []
app.process().stderr?.on('data', (d) => { const s = String(d); if (/error|constraint/i.test(s)) errors.push(`[main] ${s.trim()}`) })
const win = await app.firstWindow()
win.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`))
win.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${m.text()}`) })

await win.waitForLoadState('domcontentloaded')
await win.waitForFunction(() => globalThis.electronTRPC != null, { timeout: 15000 })
await passFirstRun(win) // fresh DB → complete first-run wizard to reach the shell

const ipc = (path, type, input) =>
  win.evaluate(
    ({ path, type, input }) =>
      new Promise((resolve, reject) => {
        const bridge = globalThis.electronTRPC
        const id = (globalThis.__qgId = (globalThis.__qgId || 0) + 1)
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

// The sale screen mounted at boot (no items yet) — its grid fetched empty. Create two items...
await ipc('inventory.createItem', 'mutation', { name: A, unit: 'قطعة', price: 4000, qty: 10 })
await ipc('inventory.createItem', 'mutation', { name: B, unit: 'قطعة', price: 3800, qty: 10 })

// ...then leave and return to the sale screen so it refetches quickItems.
await win.locator('nav').getByText(NAV_OTHER).click()
await win.locator('nav').getByText(NAV_SALE).click()

// The grid renders each product as a button tile (name + price). No search performed, cart empty —
// so an item name on the sale screen can only be a quick-grid tile.
const tileA = await win.getByRole('button', { name: new RegExp(A) }).first().waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)
const tileB = await win.getByRole('button', { name: new RegExp(B) }).first().waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)

await app.close()
try { rmSync(userDataDir, { recursive: true, force: true }) } catch {}

let failed = false
const check = (name, ok) => { console.log(`  ${ok ? 'OK ' : 'XX '} ${name}`); if (!ok) failed = true }
console.log('Sale screen quick grid shows product tiles:')
check('first product appears as a quick-grid tile', tileA)
check('second product appears as a quick-grid tile', tileB)

if (errors.length) { console.log(`\nerrors (${errors.length}):`); for (const e of errors) console.log(`  - ${e}`); failed = true }
else console.log('\nerrors (0)')

if (failed) fail('quick grid did not show product tiles (see above)')
console.log('\nQUICKGRID E2E PASS')
process.exit(0)
