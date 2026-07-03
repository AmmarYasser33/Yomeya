// Adding the same product more than once must bump the line quantity, not duplicate the line —
// and it must work regardless of entry point (search, quick grid, barcode). Before the fix the store's
// addLine always appended, and the quick grid added description-only quick-sale lines (a different
// identity from search adds, and they didn't deduct the item's stock). This drives the BUILT app:
//   search the item (qty 1) → tap its quick-grid tile (merges to qty 2) → one invoice line, stock −2.
// Run after `npm run build` with the Electron-ABI binary (`npm run rebuild:electron`):
//   node e2e/add-product.mjs
import { _electron as electron } from 'playwright'
import { passFirstRun } from './_first-run.mjs'
import { mkdtempSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
const fail = (msg) => { console.error(`ADD-PRODUCT E2E FAIL: ${msg}`); process.exit(1) }

const ITEM = 'شاي'
const START_QTY = 10
const SEARCH_PLACEHOLDER = 'ابحث باسم الصنف أو امسح الباركود…' // pos.searchPlaceholder
const PAY_CASH = /كاش/        // pos.payCash
const CONFIRM = /تمام البيعة/ // components.paymentModal.confirm
const EMPTY = 'ابدأ بيعة جديدة' // pos.empty
const NAV_SALE = 'البيع'        // nav.sale
const NAV_OTHER = 'دفتر العملاء' // nav.customers (navigate away to force a sale-screen remount)

const userDataDir = mkdtempSync(join(tmpdir(), 'yomeya-add-'))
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
        const id = (globalThis.__apId = (globalThis.__apId || 0) + 1)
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

// Create the item, then revisit the sale screen so the quick grid picks it up.
await ipc('inventory.createItem', 'mutation', { name: ITEM, unit: 'قطعة', price: 4000, qty: START_QTY })
await win.locator('nav').getByText(NAV_OTHER).click()
await win.locator('nav').getByText(NAV_SALE).click()

// Add #1 — via search + Enter.
const search = win.getByPlaceholder(SEARCH_PLACEHOLDER)
await search.fill(ITEM)
await search.press('Enter')
await win.getByText(EMPTY).first().waitFor({ state: 'detached', timeout: 8000 }).catch(() => {}) // cart no longer empty

// Add #2 — via the quick-grid tile (same product, different entry point). Should MERGE, not duplicate.
await win.getByRole('button', { name: new RegExp(ITEM) }).first().click()

// Pay cash, exact amount.
await win.getByRole('button', { name: PAY_CASH }).click()
await win.getByRole('button', { name: CONFIRM }).click()
await win.getByText(EMPTY).first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => {})

// Authoritative checks via IPC: one merged line at qty 2, real item target, stock decremented by 2.
let invoice = null
try { invoice = await ipc('pos.getInvoice', 'query', { id: 1 }) } catch (e) { invoice = { __error: String(e) } }
let stockQty = null
try { const hits = await ipc('pos.searchItems', 'query', { q: ITEM }); stockQty = Array.isArray(hits) && hits[0] ? hits[0].qty : null } catch { /* ignore */ }

await app.close()
try { rmSync(userDataDir, { recursive: true, force: true }) } catch {}

const lines = invoice && Array.isArray(invoice.lines) ? invoice.lines : null
const ln = lines && lines.length === 1 ? lines[0] : null
let failed = false
const check = (name, ok, detail = '') => { console.log(`  ${ok ? 'OK ' : 'XX '} ${name}${ok ? '' : ` — ${detail}`}`); if (!ok) failed = true }
console.log('Add same product twice (search + quick grid) → merged line:')
check('exactly one invoice line (no duplicate)', lines != null && lines.length === 1, JSON.stringify(invoice))
check('the merged line quantity is 2', ln != null && ln.qty === 2, JSON.stringify(ln))
check('the line is a real item (itemId set, not a quick-sale)', ln != null && typeof ln.itemId === 'number', JSON.stringify(ln))
check('item stock decremented by 2 (grid tap deducts stock)', stockQty === START_QTY - 2, `stock=${stockQty}, expected ${START_QTY - 2}`)

if (errors.length) { console.log(`\nerrors (${errors.length}):`); for (const e of errors) console.log(`  - ${e}`); failed = true }
else console.log('\nerrors (0)')

if (failed) fail('one or more add-product assertions failed (see above)')
console.log('\nADD-PRODUCT E2E PASS')
process.exit(0)
