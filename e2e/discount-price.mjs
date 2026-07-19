// Editable line price + a real discount, end-to-end in the BUILT app.
// Drives the real user flow:
//   1. Fresh boot (no PIN → POS + protected procedures both open).
//   2. Create an item via IPC, priced above its cost.
//   3. Search it into the cart.
//   4. Tap the line's price cell and haggle it DOWN below the item's cost.
//   5. The advisory below-cost warning appears (never blocks anything).
//   6. Open the discount modal (F4) and apply a 10% discount.
//   7. Pay "كاش" (exact amount) and clear the cart.
//   8. Read the persisted invoice back and assert the edited price, the discount kind, and the
//      cash/credit split all landed correctly.
// Run after `npm run build` with the Electron-ABI binary (`npm run rebuild:electron`):
//   node e2e/discount-price.mjs
import { _electron as electron } from 'playwright'
import { passFirstRun } from './_first-run.mjs'
import { mkdtempSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
const fail = (msg) => { console.error(`DISCOUNT/PRICE E2E FAIL: ${msg}`); process.exit(1) }

const ITEM = 'شاي'
const SEARCH_PLACEHOLDER = 'ابحث باسم الصنف أو امسح الباركود…' // pos.searchPlaceholder
const PRICE_LABEL = 'السعر' // components.invoiceTable.price
const BELOW_COST = 'السعر أقل من التكلفة' // pos.belowCost
const DISCOUNT_VALUE_LABEL = 'قيمة الخصم' // pos.discountValue
const DISCOUNT_APPLY = 'طبّق الخصم' // pos.discountApply
const PAY_CASH = /كاش/ // pos.payCash
const CONFIRM = /تمام البيعة/ // components.paymentModal.confirm
const EMPTY = 'ابدأ بيعة جديدة' // pos.empty — shown after the cart clears on a saved sale

const userDataDir = mkdtempSync(join(tmpdir(), 'yomeya-discount-price-'))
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
        const id = (globalThis.__dpId = (globalThis.__dpId || 0) + 1)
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

// 1+2. A real item priced 40.00 with a 30.00 cost — haggling it down to 25.00 undercuts cost.
await ipc('inventory.createItem', 'mutation', { name: ITEM, unit: 'قطعة', price: 4000, costAvg: 3000, qty: 10 })

// 3. Search it into the cart.
const search = win.getByPlaceholder(SEARCH_PLACEHOLDER)
await search.fill(ITEM)
await search.press('Enter')
const lineAdded = await win
  .getByText(ITEM, { exact: true })
  .first()
  .waitFor({ state: 'visible', timeout: 8000 })
  .then(() => true)
  .catch(() => false)

// 4. Tap the price cell, clear it, and haggle down to 25.00 (2500 قرش) — below the 30.00 cost.
await win.getByRole('button', { name: PRICE_LABEL }).click()
const priceEditor = win.locator('input[inputmode="decimal"]')
const editorOpened = await priceEditor.waitFor({ state: 'visible', timeout: 4000 }).then(() => true).catch(() => false)
await priceEditor.fill('25')
await priceEditor.press('Enter')

// 5. The advisory below-cost warning shows — nothing else about the sale is blocked.
const belowCostShown = await win
  .getByText(BELOW_COST)
  .first()
  .waitFor({ state: 'visible', timeout: 4000 })
  .then(() => true)
  .catch(() => false)

// 6. Open the discount modal (F4) and apply a 10% discount.
await win.keyboard.press('F4')
await win.getByLabel(DISCOUNT_VALUE_LABEL).fill('10')
await win.getByRole('button', { name: DISCOUNT_APPLY }).click()

// 7. Pay cash, exact amount.
await win.getByRole('button', { name: PAY_CASH }).click()
await win.getByRole('button', { name: CONFIRM }).click()

// 8. A saved sale clears the cart back to the empty state.
const cartCleared = await win
  .getByText(EMPTY)
  .first()
  .waitFor({ state: 'visible', timeout: 8000 })
  .then(() => true)
  .catch(() => false)

// Inspect the persisted invoice directly.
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
console.log('Editable line price + real discount, end-to-end:')
check('item searched into the cart', lineAdded)
check('price editor opened on tap', editorOpened)
check('below-cost warning shown after haggling under cost', belowCostShown)
check('cash sale saved — cart cleared, no error', cartCleared)
check('invoice persisted', ln != null, JSON.stringify(invoice))
check('persisted line unitPrice reflects the edited price (2500)', ln != null && ln.unitPrice === 2500, JSON.stringify(ln))
check('invoice discountKind is percent', invoice != null && invoice.discountKind === 'percent', JSON.stringify(invoice))
check(
  'paidCash + onCredit equals the total',
  invoice != null && invoice.paidCash + invoice.onCredit === invoice.total,
  JSON.stringify(invoice),
)

if (errors.length) { console.log(`\nerrors (${errors.length}):`); for (const e of errors) console.log(`  - ${e}`); failed = true }
else console.log('\nerrors (0)')

if (failed) fail('one or more discount/price assertions failed (see above)')
console.log('\nDISCOUNT/PRICE E2E PASS')
process.exit(0)
