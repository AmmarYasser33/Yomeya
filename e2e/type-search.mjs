// Type anywhere → search: on the sale screen, pressing a letter while nothing is focused must jump
// into the search box and seed the query — no click on the field first. This drives the BUILT app:
//   create an item → open the sale screen (focus NOT on the search box) → type the item's name on
//   the keyboard → the search box becomes focused and holds what we typed → Enter adds exactly one
//   line (no duplicate). Proves the feature end-to-end through the real window listener + IPC + SQLite.
//
// Note on the item name: Playwright's keyboard.type() falls back to Input.insertText for off-layout
// characters (e.g. Arabic), which fires NO keydown — so it can't drive a keydown-based feature. We
// therefore use a Latin name for the realistic typing flow (real keydown events), and separately
// assert the Arabic-letter path with a synthetic keydown (the \p{L} match must survive the bundle).
//
// Run after `npm run build` with the Electron-ABI binary (`npm run rebuild:electron`):
//   node e2e/type-search.mjs
import { _electron as electron } from 'playwright'
import { passFirstRun } from './_first-run.mjs'
import { mkdtempSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
const fail = (msg) => { console.error(`TYPE-SEARCH E2E FAIL: ${msg}`); process.exit(1) }

const ITEM = 'shai' // Latin so keyboard.type sends real keydown events (see note above)
const START_QTY = 10
const SEARCH_PLACEHOLDER = 'ابحث باسم الصنف أو امسح الباركود…' // pos.searchPlaceholder
const PAY_CASH = /كاش/        // pos.payCash
const CONFIRM = /تمام البيعة/ // components.paymentModal.confirm
const EMPTY = 'ابدأ بيعة جديدة' // pos.empty
const NAV_SALE = 'البيع'        // nav.sale
const NAV_OTHER = 'دفتر العملاء' // nav.customers (navigate away to force a sale-screen remount)

const userDataDir = mkdtempSync(join(tmpdir(), 'yomeya-typesearch-'))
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
        const id = (globalThis.__tsId = (globalThis.__tsId || 0) + 1)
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

// Create the item, then revisit the sale screen so it mounts fresh.
await ipc('inventory.createItem', 'mutation', { name: ITEM, unit: 'قطعة', price: 4000, qty: START_QTY })
await win.locator('nav').getByText(NAV_OTHER).click()
await win.locator('nav').getByText(NAV_SALE).click()

// Deliberately leave focus OFF the search box (blur whatever the nav click focused), then type the
// item name straight onto the keyboard — the feature should pull focus into the search box for us.
await win.evaluate(() => { const el = document.activeElement; if (el instanceof HTMLElement) el.blur() })
const search = win.getByPlaceholder(SEARCH_PLACEHOLDER)
const focusedBefore = await search.evaluate((el) => el === document.activeElement)
await win.keyboard.type(ITEM, { delay: 60 })

// Headline assertions: typing moved focus into the box and seeded it with what we typed.
const focusedAfter = await search.evaluate((el) => el === document.activeElement)
const value = await search.inputValue()

// Enter takes the match and adds the line; pay cash to persist.
await win.keyboard.press('Enter')
await win.getByText(EMPTY).first().waitFor({ state: 'detached', timeout: 8000 }).catch(() => {})
await win.getByRole('button', { name: PAY_CASH }).click()
await win.getByRole('button', { name: CONFIRM }).click()
await win.getByText(EMPTY).first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => {})

let invoice = null
try { invoice = await ipc('pos.getInvoice', 'query', { id: 1 }) } catch (e) { invoice = { __error: String(e) } }

// Arabic-letter path: the cart is now empty again. A synthetic Arabic keydown (Playwright can't TYPE
// one) must also pull focus into the box — proving the \p{L} match works in the production bundle.
const arabicGrabs = await win.evaluate((ph) => {
  const el = document.activeElement; if (el instanceof HTMLElement) el.blur()
  const input = [...document.querySelectorAll('input')].find((i) => i.placeholder === ph)
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ش', bubbles: true }))
  return input != null && document.activeElement === input
}, SEARCH_PLACEHOLDER)

await app.close()
try { rmSync(userDataDir, { recursive: true, force: true }) } catch {}

const lines = invoice && Array.isArray(invoice.lines) ? invoice.lines : null
let failed = false
const check = (name, ok, detail = '') => { console.log(`  ${ok ? 'OK ' : 'XX '} ${name}${ok ? '' : ` — ${detail}`}`); if (!ok) failed = true }
console.log('Type anywhere → search (no click on the field):')
check('search box NOT focused before typing', focusedBefore === false, `focusedBefore=${focusedBefore}`)
check('typing a letter pulls focus into the search box', focusedAfter === true, `focusedAfter=${focusedAfter}`)
check('the box holds exactly what was typed', value === ITEM, `value=${JSON.stringify(value)}`)
check('exactly one invoice line was persisted (no duplicate)', lines != null && lines.length === 1, JSON.stringify(invoice))
check('an Arabic letter also pulls focus into the box (production \\p{L} match)', arabicGrabs === true, `arabicGrabs=${arabicGrabs}`)

if (errors.length) { console.log(`\nerrors (${errors.length}):`); for (const e of errors) console.log(`  - ${e}`); failed = true }
else console.log('\nerrors (0)')

if (failed) fail('one or more type-search assertions failed (see above)')
console.log('\nTYPE-SEARCH E2E PASS')
process.exit(0)
