// Day-locked POS, end-to-end in the BUILT app. Reproduces the reported bug: after the owner closes
// the business day (تقفيل اليومية), trying to sell threw a raw error that surfaced as the generic
// "حصل خطأ". Drives the real flow:
//   1. Fresh boot (no PIN → POS + protected procedures both open).
//   2. Create an item, then close today's day via close.closeDay.
//   3. pos.saveSale is now rejected, and the rejection carries the close.dayLocked messageKey
//      (which the renderer maps to a clear Arabic line — no more generic "حصل خطأ").
//   4. After a reload the POS shows the day-closed banner and the "كاش" (pay) button is disabled,
//      so the owner sees WHY before trying.
// Run after `npm run build` with the Electron-ABI binary (`npm run rebuild:electron`):
//   node e2e/day-locked.mjs
import { _electron as electron } from 'playwright'
import { mkdtempSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
const fail = (msg) => { console.error(`DAY-LOCKED E2E FAIL: ${msg}`); process.exit(1) }

const ITEM = 'شاي'
const BANNER = /اليومية اتقفلت/ // close.dayLocked
const PAY_CASH = /كاش/ // pos.payCash

const userDataDir = mkdtempSync(join(tmpdir(), 'yomeya-daylock-'))
const app = await electron.launch({ args: ['out/main/index.js', `--user-data-dir=${userDataDir}`], env })

// The two rejections we deliberately trigger (saveSale on a closed day) are logged by Main as errors;
// whitelist close.dayLocked so the gate doesn't count the expected behavior as a failure.
const errors = []
app.process().stderr?.on('data', (d) => {
  const s = String(d)
  if (/error/i.test(s) && !/close\.dayLocked|dayLocked/.test(s)) errors.push(`[main] ${s.trim()}`)
})
const win = await app.firstWindow()
win.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`))
win.on('console', (m) => { if (m.type() === 'error' && !/dayLocked/.test(m.text())) errors.push(`[console] ${m.text()}`) })

await win.waitForLoadState('domcontentloaded')
await win.waitForFunction(() => globalThis.electronTRPC != null, { timeout: 15000 })

const ipc = (path, type, input) =>
  win.evaluate(
    ({ path, type, input }) =>
      new Promise((resolve, reject) => {
        const bridge = globalThis.electronTRPC
        const id = (globalThis.__dlId = (globalThis.__dlId || 0) + 1)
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

// 1+2. Create an item, then close today's day.
await ipc('inventory.createItem', 'mutation', { name: ITEM, unit: 'قطعة', price: 4000, qty: 10 })
await ipc('close.closeDay', 'mutation', { counted: 0 })

// 3. A sale on the closed day must be rejected, and the error must carry close.dayLocked.
let saveErr = ''
try {
  await ipc('pos.saveSale', 'mutation', { branchId: 1, onCredit: 0, paidCash: 4000, lines: [{ itemId: 1, qty: 1, unitPrice: 4000 }] })
} catch (e) { saveErr = String(e) }
const rejected = saveErr !== ''
const carriesKey = /close\.dayLocked/.test(saveErr)

// 4. Reload so the POS re-fetches dayStatus → banner + disabled pay.
await win.reload()
await win.waitForFunction(() => globalThis.electronTRPC != null, { timeout: 15000 })
const bannerShown = await win.getByText(BANNER).first().waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)
const payDisabled = await win.getByRole('button', { name: PAY_CASH }).isDisabled().catch(() => false)

await app.close()
try { rmSync(userDataDir, { recursive: true, force: true }) } catch {}

let failed = false
const check = (name, ok, detail = '') => {
  console.log(`  ${ok ? 'OK ' : 'XX '} ${name}${ok ? '' : ` — ${detail}`}`)
  if (!ok) failed = true
}
console.log('Day-locked POS, end-to-end:')
check('sale on a closed day is rejected', rejected)
check('rejection carries close.dayLocked (renderer maps it to a clear message)', carriesKey, saveErr)
check('day-closed banner is shown after reload', bannerShown)
check('pay button is disabled on a closed day', payDisabled)

if (errors.length) { console.log(`\nerrors (${errors.length}):`); for (const e of errors) console.log(`  - ${e}`); failed = true }
else console.log('\nerrors (0)')

if (failed) fail('one or more day-locked assertions failed (see above)')
console.log('\nDAY-LOCKED E2E PASS')
process.exit(0)
