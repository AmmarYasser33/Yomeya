// Validates the three sale-screen fixes end-to-end in the BUILT app:
//   1. Live search dropdown: typing surfaces a results list; clicking a row adds that exact line.
//   2. Mixed/credit sale: cash tendered below the total becomes customer credit once a customer is
//      picked — paidCash goes to the drawer, the shortfall onto the customer's tab.
//   3. Live top bar: the drawer-balance pill reflects the cash actually taken (not a static 0.00).
// Run after `npm run build` with the Electron-ABI binary (`npm run rebuild:electron`):
//   node e2e/sale-credit.mjs
import { _electron as electron } from 'playwright'
import { passFirstRun } from './_first-run.mjs'
import { mkdtempSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
const fail = (msg) => { console.error(`SALE-CREDIT E2E FAIL: ${msg}`); process.exit(1) }

const ITEM = 'شاي'
const CUSTOMER = 'الحاج سامي'
const SEARCH_PLACEHOLDER = 'ابحث باسم الصنف أو امسح الباركود…'
const PAY_CASH = /كاش/
const CHOOSE_CUSTOMER = /اختر العميل/
const CONFIRM = /تمام البيعة/
const EMPTY = 'ابدأ بيعة جديدة'

const userDataDir = mkdtempSync(join(tmpdir(), 'yomeya-credit-'))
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
        const id = (globalThis.__cId = (globalThis.__cId || 0) + 1)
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

// Seed: a customer to carry the credit, and an item priced 100.00 (10000 piastres).
const cust = await ipc('parties.createCustomer', 'mutation', { name: CUSTOMER, phone: '0100' })
await ipc('inventory.createItem', 'mutation', { name: ITEM, unit: 'قطعة', price: 10000, qty: 10 })

// 1. Live search dropdown → click the result row.
const search = win.getByPlaceholder(SEARCH_PLACEHOLDER)
await search.fill(ITEM)
const dropdown = win.locator('#sale-search-results')
const dropdownShown = await dropdown.waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)
await dropdown.getByText(ITEM, { exact: false }).first().click()
const lineAdded = await win.getByText(ITEM, { exact: true }).first().waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)

// 2. Pay cash SHORT (60.00 of 100.00) → choose the customer → confirm; the rest is credit.
await win.getByRole('button', { name: PAY_CASH }).click()
const received = await win.getByPlaceholder('100.00')
await received.fill('60')
const confirmBtn = win.getByRole('button', { name: CONFIRM })
const blockedBeforeCustomer = await confirmBtn.isDisabled()
await win.getByRole('button', { name: CHOOSE_CUSTOMER }).click()
await win.getByText(CUSTOMER, { exact: false }).first().click()
await win.waitForFunction(() => {
  const btns = [...document.querySelectorAll('button')].filter((b) => /تمام البيعة/.test(b.textContent || ''))
  return btns.length > 0 && !btns[0].disabled
}, { timeout: 8000 }).catch(() => {})
await confirmBtn.click()
const cartCleared = await win.getByText(EMPTY).first().waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)

// Inspect the persisted split + the customer's tab.
let invoice = null, customer = null
try { invoice = await ipc('pos.getInvoice', 'query', { id: 1 }) } catch (e) { invoice = { __error: String(e) } }
try { customer = await ipc('parties.getCustomer', 'query', { id: cust.id }) } catch (e) { customer = { __error: String(e) } }

// 3. Top bar reflects the cash actually taken (60.00) — poll across the refetch interval.
const topbarLive = await win.waitForFunction(
  () => !!document.querySelector('header') && /60\.00/.test(document.querySelector('header').textContent || ''),
  { timeout: 14000 },
).then(() => true).catch(() => false)

await app.close()
try { rmSync(userDataDir, { recursive: true, force: true }) } catch {}

let failed = false
const check = (name, ok, detail = '') => { console.log(`  ${ok ? 'OK ' : 'XX '} ${name}${ok ? '' : ` — ${detail}`}`); if (!ok) failed = true }
console.log('Search dropdown + mixed credit sale + live top bar:')
check('search dropdown appeared', dropdownShown)
check('clicking a result added the line', lineAdded)
check('confirm blocked until a customer is chosen', blockedBeforeCustomer)
check('cart cleared after confirming the mixed sale', cartCleared)
check('invoice split: paidCash 6000 / onCredit 4000', invoice && invoice.paidCash === 6000 && invoice.onCredit === 4000, JSON.stringify(invoice))
check('invoice carries the customer', invoice && invoice.customerId === cust.id, JSON.stringify(invoice && { customerId: invoice.customerId }))
check('customer tab rose by the credit (4000)', customer && customer.balance === 4000, JSON.stringify(customer))
check('top bar shows the live drawer balance (60.00)', topbarLive)

if (errors.length) { console.log(`\nerrors (${errors.length}):`); for (const e of errors) console.log(`  - ${e}`); failed = true }
else console.log('\nerrors (0)')

if (failed) fail('one or more assertions failed (see above)')
console.log('\nSALE-CREDIT E2E PASS')
process.exit(0)
