// Cash sale of a real item, end-to-end in the BUILT app. Reproduces the il_one_target failure:
// the sale screen carries the item name as `description` alongside itemId, so the invoice-line
// insert used to present two targets and SQLite rejected it. Drives the real user flow:
//   1. Fresh boot (no PIN → POS + protected procedures both open).
//   2. Create an item via IPC.
//   3. Type its name in the search box + Enter → it lands in the cart (itemId + display name).
//   4. Click "كاش" → "تمام البيعة" (exact payment).
//   5. The cart clears with no error, and the persisted invoice line has exactly one target
//      (itemId set, description null, name resolved from the item).
// Run after `npm run build` with the Electron-ABI binary (`npm run rebuild:electron`):
//   node e2e/sale.mjs
import { _electron as electron } from 'playwright'
import { passFirstRun } from './_first-run.mjs'
import { mkdtempSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
const fail = (msg) => { console.error(`SALE E2E FAIL: ${msg}`); process.exit(1) }

const ITEM = 'شاي'
const SEARCH_PLACEHOLDER = 'ابحث باسم الصنف أو امسح الباركود…' // pos.searchPlaceholder
const PAY_CASH = /كاش/ // pos.payCash
const CONFIRM = /تمام البيعة/ // components.paymentModal.confirm
const EMPTY = 'ابدأ بيعة جديدة' // pos.empty — shown after the cart clears on a saved sale

const userDataDir = mkdtempSync(join(tmpdir(), 'yomeya-sale-'))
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
        const id = (globalThis.__saleId = (globalThis.__saleId || 0) + 1)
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

// 1+2. Create a real item (no PIN configured → the protected procedure passes).
await ipc('inventory.createItem', 'mutation', { name: ITEM, unit: 'قطعة', price: 4000, qty: 10 })

// 3. Search it into the cart: this adds a line carrying itemId AND the display name as description.
const search = win.getByPlaceholder(SEARCH_PLACEHOLDER)
await search.fill(ITEM)
await search.press('Enter')
const lineAdded = await win
  .getByText(ITEM, { exact: true })
  .first()
  .waitFor({ state: 'visible', timeout: 8000 })
  .then(() => true)
  .catch(() => false)

// 4. Pay cash, exact amount.
await win.getByRole('button', { name: PAY_CASH }).click()
await win.getByRole('button', { name: CONFIRM }).click()

// 5. A saved sale clears the cart back to the empty state.
const cartCleared = await win
  .getByText(EMPTY)
  .first()
  .waitFor({ state: 'visible', timeout: 8000 })
  .then(() => true)
  .catch(() => false)

// Inspect the persisted invoice line directly.
let invoice = null
try { invoice = await ipc('pos.getInvoice', 'query', { id: 1 }) } catch (e) { invoice = { __error: String(e) } }

await app.close()
try { rmSync(userDataDir, { recursive: true, force: true }) } catch {}

let failed = false
const check = (name, ok, detail = '') => {
  console.log(`  ${ok ? 'OK ' : 'XX '} ${name}${ok ? '' : ` — ${detail}`}`)
  if (!ok) failed = true
}
const ln = invoice && Array.isArray(invoice.lines) ? invoice.lines[0] : null
console.log('Cash sale of a real item, end-to-end:')
check('item searched into the cart', lineAdded)
check('cash sale saved — cart cleared, no error', cartCleared)
check('invoice persisted', ln != null, JSON.stringify(invoice))
check('invoice line has one target (itemId set, description null)', ln != null && typeof ln.itemId === 'number' && ln.description === null, JSON.stringify(ln))
check('line name resolves from the item', ln != null && ln.name === ITEM, JSON.stringify(ln))

if (errors.length) { console.log(`\nerrors (${errors.length}):`); for (const e of errors) console.log(`  - ${e}`); failed = true }
else console.log('\nerrors (0)')

if (failed) fail('one or more sale assertions failed (see above)')
console.log('\nSALE E2E PASS')
process.exit(0)
