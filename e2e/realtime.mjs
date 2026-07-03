// Proves money movements update the always-mounted TopBar drawer pill in REAL TIME (via cache
// invalidation), not on the 10s poll. The discriminator is the 3.5s wait: the TopBar drawer query
// has refetchInterval 10_000, so before the invalidateMoney() fix the pill stayed stale for up to
// 10s after a sale/deposit; now each money mutation invalidates cash.drawerBalance and it refreshes
// at once. Two distinct vanilla-client paths feed the always-mounted consumer here: a POS cash sale
// and a drawer deposit.
// Run after `npm run build` with the Electron-ABI binary (`npm run rebuild:electron`):
//   node e2e/realtime.mjs
import { _electron as electron } from 'playwright'
import { passFirstRun } from './_first-run.mjs'
import { mkdtempSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
const fail = (msg) => { console.error(`REALTIME E2E FAIL: ${msg}`); process.exit(1) }

const ITEM = 'شاي'
const SEARCH_PLACEHOLDER = 'ابحث باسم الصنف أو امسح الباركود…' // pos.searchPlaceholder
const PAY_CASH = /كاش/                 // pos.payCash
const CONFIRM = /تمام البيعة/          // components.paymentModal.confirm
const EMPTY = 'ابدأ بيعة جديدة'        // pos.empty
const NAV_DRAWER = 'الخزنة'            // nav.drawer
const DEPOSIT_BTN = 'حطيت فلوس في الدرج' // cash.deposit (button + modal title)
const AMOUNT = 'المبلغ'                // cash.amountLabel
const DEPOSIT_CONFIRM = 'سجّل الإيداع'  // cash.depositConfirm
const POLL_INTERVAL_MS = 10_000        // TopBar.drawerQuery.refetchInterval — the bar we must beat
const REALTIME_BUDGET_MS = 3500        // well under the poll: a pass here means invalidation, not polling

const userDataDir = mkdtempSync(join(tmpdir(), 'yomeya-rt-'))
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
        const id = (globalThis.__rtId = (globalThis.__rtId || 0) + 1)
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

const header = () => win.locator('header')
// Poll the TopBar text until it shows `expected`, capped at `ms`. Returns the time it took (or -1).
async function awaitDrawer(expected, ms) {
  const start = Date.now()
  for (;;) {
    const txt = (await header().innerText()).replace(/\s+/g, ' ')
    if (txt.includes(expected)) return Date.now() - start
    if (Date.now() - start >= ms) return -1
    await win.waitForTimeout(120)
  }
}

// Baseline: fresh DB, no PIN → books open → the TopBar drawer pill is visible and reads 0.00.
const startShows0 = (await awaitDrawer('0.00', 4000)) >= 0

// Path 1 — POS cash sale (vanilla client). 40.00 to the drawer.
await ipc('inventory.createItem', 'mutation', { name: ITEM, unit: 'قطعة', price: 4000, qty: 10 })
const search = win.getByPlaceholder(SEARCH_PLACEHOLDER)
await search.fill(ITEM)
await search.press('Enter')
await win.getByText(ITEM, { exact: true }).first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => {})
await win.getByRole('button', { name: PAY_CASH }).click()
await win.getByRole('button', { name: CONFIRM }).click()
await win.getByText(EMPTY).first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => {})
const saleMs = await awaitDrawer('40.00', REALTIME_BUDGET_MS)
const saleRealtime = saleMs >= 0

// Path 2 — drawer deposit (vanilla client, different screen). +10.00 → 50.00, observed on the same
// always-mounted TopBar without navigating away from it.
await win.locator('nav').getByText(NAV_DRAWER).click()
await win.getByRole('button', { name: DEPOSIT_BTN }).first().click()
await win.getByLabel(AMOUNT, { exact: true }).fill('10')
await win.getByRole('button', { name: DEPOSIT_CONFIRM }).click()
const depositMs = await awaitDrawer('50.00', REALTIME_BUDGET_MS)
const depositRealtime = depositMs >= 0

await app.close()
try { rmSync(userDataDir, { recursive: true, force: true }) } catch {}

let failed = false
const check = (name, ok, detail = '') => { console.log(`  ${ok ? 'OK ' : 'XX '} ${name}${ok ? '' : ` — ${detail}`}`); if (!ok) failed = true }
console.log(`Real-time TopBar drawer updates (budget ${REALTIME_BUDGET_MS}ms < ${POLL_INTERVAL_MS}ms poll):`)
check('TopBar drawer pill is live and starts at 0.00', startShows0)
check('cash sale updates the drawer pill in real time', saleRealtime, `not 40.00 within ${REALTIME_BUDGET_MS}ms`)
check('drawer deposit updates the drawer pill in real time', depositRealtime, `not 50.00 within ${REALTIME_BUDGET_MS}ms`)
if (saleRealtime) console.log(`     (sale reflected in ${saleMs}ms)`)
if (depositRealtime) console.log(`     (deposit reflected in ${depositMs}ms)`)

if (errors.length) { console.log(`\nerrors (${errors.length}):`); for (const e of errors) console.log(`  - ${e}`); failed = true }
else console.log('\nerrors (0)')

if (failed) fail('one or more real-time assertions failed (see above)')
console.log('\nREALTIME E2E PASS')
process.exit(0)
