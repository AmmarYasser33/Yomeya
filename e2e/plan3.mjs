// Plan 3 (understanding) + shell-wiring end-to-end validation. Boots the BUILT app against a
// FRESH user-data-dir and does two things the unit tests can't:
//   A. Drives the reports IPC (daySummary/monthlyPnl/topItems/lowStock/debtAging/cashStatement)
//      through the real electron-trpc bridge + SQLite after seeding a cash sale + an expense.
//   B. Clicks through EVERY sidebar nav route and asserts each renders a real screen — not the
//      "coming soon" placeholder — and that no console/page errors fire. This is the guard for the
//      shell-routing gap (screens built but never wired into RouteContent).
// Run after `npm run build` with the Electron-ABI native binary (`npm run rebuild:electron`):
//   node e2e/plan3.mjs
import { _electron as electron } from 'playwright'
import { passFirstRun } from './_first-run.mjs'
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE // VS Code sets this; it makes Electron run as plain Node

const fail = (msg) => {
  console.error(`PLAN3 E2E FAIL: ${msg}`)
  process.exit(1)
}

const SOON = 'لسه بنجهّزها' // i18n app.soon — the "coming soon" placeholder text
const NAV = ['sale', 'inventory', 'customers', 'suppliers', 'expenses', 'drawer', 'close', 'reports', 'settings']

const userDataDir = mkdtempSync(join(tmpdir(), 'yomeya-e2e-')) // fresh DB → no PIN, protected procs open
const shotDir = '.superpowers/sdd' // gitignored scratch — never committed
try { mkdirSync(shotDir, { recursive: true }) } catch { /* exists */ }

const app = await electron.launch({ args: ['out/main/index.js', `--user-data-dir=${userDataDir}`], env })

const errors = []
app.process().stderr?.on('data', (d) => {
  const s = String(d)
  if (/error/i.test(s)) errors.push(`[main stderr] ${s.trim()}`)
})

const win = await app.firstWindow()
win.on('console', (m) => {
  if (m.type() === 'error') errors.push(`[console] ${m.text()}`)
})
win.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`))

await win.waitForLoadState('domcontentloaded')
await win.waitForFunction(() => globalThis.electronTRPC != null, { timeout: 15000 })
await passFirstRun(win) // fresh DB → first-run wizard blocks the shell; complete it to reach the routes

// ── Part A: reports IPC round-trips over the real bridge ───────────────────────────────────────
const reports = await win
  .evaluate(async () => {
    const bridge = globalThis.electronTRPC
    let nextId = 1
    const call = (path, type, input) =>
      new Promise((resolve, reject) => {
        const id = nextId++
        bridge.onMessage((res) => {
          if (!res || res.id !== id) return
          if (res.error) reject(new Error(`${path}: ${JSON.stringify(res.error.json ?? res.error)}`))
          else resolve(res.result.data.json)
        })
        bridge.sendMessage({
          method: 'request',
          operation: { id, type, path, input: input === undefined ? undefined : { json: input } },
        })
        setTimeout(() => reject(new Error(`${path} timed out`)), 8000)
      })

    const r = {}
    // Seed: a stocked item, a 2-unit cash sale (price 5000, cost 3000), and an expense of 2000.
    const item = await call('inventory.createItem', 'mutation', {
      name: 'صنف تقرير', unit: 'قطعة', price: 5000, costAvg: 3000, qty: 10,
    })
    await call('pos.saveSale', 'mutation', {
      branchId: 1, lines: [{ itemId: item.id, qty: 2, unitPrice: 5000 }], paidCash: 10000, onCredit: 0,
    })
    await call('cash.recordExpense', 'mutation', { amount: 2000, category: 'other', note: 'مصروف اختبار' })

    r.day = await call('reports.daySummary', 'query', {})
    const month = r.day.date.slice(0, 7) // derive month from the sale's business day (DST-safe)
    r.pnl = await call('reports.monthlyPnl', 'query', { month })
    r.top = await call('reports.topItems', 'query', { period: { kind: 'month', month } })
    r.low = await call('reports.lowStock', 'query', undefined)
    r.aging = await call('reports.debtAging', 'query', undefined)
    r.cash = await call('reports.cashStatement', 'query', { filter: {} })
    return r
  })
  .catch((e) => ({ __error: String(e) }))

// ── Part B: navigate every sidebar route, assert no "coming soon", screenshot each ──────────────
const navButtons = win.locator('nav ul li button')
const navCount = await navButtons.count().catch(() => 0)
const screens = []
if (navCount > 0) {
  for (let i = 0; i < navCount; i++) {
    const route = NAV[i] ?? `#${i}`
    await navButtons.nth(i).click()
    await win.waitForTimeout(200) // let the route render
    const mainText = await win.locator('main').innerText().catch(() => '')
    try { writeFileSync(join(shotDir, `e2e-plan3-${route}.png`), await win.screenshot()) } catch { /* ignore */ }
    screens.push({ route, showsSoon: mainText.includes(SOON), len: mainText.trim().length })
  }
}

await app.close()
try { rmSync(userDataDir, { recursive: true, force: true }) } catch {}

let failed = false
const check = (name, actual, want) => {
  const ok = JSON.stringify(actual) === JSON.stringify(want)
  console.log(`  ${ok ? 'OK ' : 'XX '} ${name} = ${JSON.stringify(actual)}${ok ? '' : ` (want ${JSON.stringify(want)})`}`)
  if (!ok) failed = true
}

console.log('Plan 3 reports (real IPC + SQLite):')
if (reports.__error) fail(`reports round-trip error: ${reports.__error}`)
check('daySummary.sales', reports.day?.sales, 10000)
check('daySummary.grossProfit (sales − COGS 6000)', reports.day?.grossProfit, 4000)
check('daySummary.expenses', reports.day?.expenses, 2000)
check('monthlyPnl.sales', reports.pnl?.sales, 10000)
check('monthlyPnl.cogs', reports.pnl?.cogs, 6000)
check('monthlyPnl.netProfit (gross 4000 − exp 2000)', reports.pnl?.netProfit, 2000)
check('topItems.bySales[0].qtySold', reports.top?.bySales?.[0]?.qtySold, 2)
check('topItems.bySales[0].salesTotal', reports.top?.bySales?.[0]?.salesTotal, 10000)
check('debtAging is empty (no credit)', reports.aging, [])
check('lowStock is an array', Array.isArray(reports.low), true)
check('cashStatement row count (sale_cash + expense)', reports.cash?.length, 2)
const expenseRow = reports.cash?.find((r) => r.type === 'expense')
const saleRow = reports.cash?.find((r) => r.type === 'sale_cash')
check('cashStatement expense signed (−)', expenseRow?.signed, -2000)
check('cashStatement sale_cash signed (+)', saleRow?.signed, 10000)

console.log('\nShell navigation (every nav route renders a real screen):')
check('nav button count', navCount, 9)
for (const s of screens) {
  const ok = !s.showsSoon && s.len > 0
  console.log(`  ${ok ? 'OK ' : 'XX '} ${s.route.padEnd(10)} rendered (chars=${s.len}${s.showsSoon ? ', SHOWS COMING-SOON' : ''})`)
  if (!ok) failed = true
}

if (errors.length > 0) {
  console.log(`\nerrors (${errors.length}):`)
  for (const e of errors) console.log(`  - ${e}`)
  failed = true
} else {
  console.log('\nerrors (0)')
}

if (failed) fail('one or more Plan-3 assertions failed (see above)')
console.log('\nPLAN3 E2E PASS')
process.exit(0)
