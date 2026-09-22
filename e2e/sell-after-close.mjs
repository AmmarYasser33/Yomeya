// Sell-after-close, end-to-end in the BUILT app. Proves the sessions model:
//   1. Fresh boot (no PIN → POS + protected procedures both open).
//   2. Create an item, book a cash sale, close the day.
//   3. A sale AFTER the close still succeeds (selling is never gated).
//   4. A SECOND close the same day succeeds and opens at the first close's counted.
//   5. After a reload the POS shows NO day-closed banner and the "كاش" button is enabled.
// Run after `npm run build` with the Electron-ABI binary (`npm run rebuild:electron`):
//   node e2e/sell-after-close.mjs
import { _electron as electron } from 'playwright'
import { passFirstRun } from './_first-run.mjs'
import { mkdtempSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
const fail = (msg) => { console.error(`SELL-AFTER-CLOSE E2E FAIL: ${msg}`); process.exit(1) }

const ITEM = 'شاي'
const BANNER = /اليومية اتقفلت/ // the removed day-lock banner must NOT appear
const PAY_CASH = /كاش/

const userDataDir = mkdtempSync(join(tmpdir(), 'yomeya-sellafter-'))
const app = await electron.launch({ args: ['out/main/index.js', `--user-data-dir=${userDataDir}`], env })

const errors = []
app.process().stderr?.on('data', (d) => { const s = String(d); if (/error/i.test(s)) errors.push(`[main] ${s.trim()}`) })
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
        const id = (globalThis.__sacId = (globalThis.__sacId || 0) + 1)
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

// 1+2. item, a cash sale (drawer +4000), then close at 4000.
await ipc('inventory.createItem', 'mutation', { name: ITEM, unit: 'قطعة', price: 4000, qty: 10 })
await ipc('pos.saveSale', 'mutation', { branchId: 1, onCredit: 0, paidCash: 4000, lines: [{ itemId: 1, qty: 1, unitPrice: 4000 }] })
await ipc('close.closeDay', 'mutation', { counted: 4000 })

// 3. A sale AFTER the close must succeed.
let soldAfterClose = false
try {
  await ipc('pos.saveSale', 'mutation', { branchId: 1, onCredit: 0, paidCash: 4000, lines: [{ itemId: 1, qty: 1, unitPrice: 4000 }] })
  soldAfterClose = true
} catch (e) { errors.push(`[sale-after-close] ${String(e)}`) }

// 4. A second close the same day must succeed and open at the prior counted (4000), and its session
//    summary must count only the between-closes sale (the sold-after-close one), not the first sale.
let secondCloseOpening = null
let secondCloseSales = null
let closeBackup = null
try {
  const { dayClose, summary, backup } = await ipc('close.closeDay', 'mutation', { counted: 8000 })
  secondCloseOpening = dayClose.opening
  secondCloseSales = summary.sales
  closeBackup = backup
} catch (e) { errors.push(`[second-close] ${String(e)}`) }

// 4b. The close must have taken a real copy. Only the built app exercises the boot wiring that
//     points the backup engine at this run's user-data dir and hands the close its backup function,
//     so no unit test can prove this — and a close that silently copies nothing looks identical.
let backupStatus = null
try {
  backupStatus = await ipc('backup.status', 'query', undefined)
} catch (e) { errors.push(`[backup-status] ${String(e)}`) }

// 5. Reload → no banner, pay enabled.
await win.reload()
await win.waitForFunction(() => globalThis.electronTRPC != null, { timeout: 15000 })
const bannerGone = await win.getByText(BANNER).first().waitFor({ state: 'visible', timeout: 1500 }).then(() => false).catch(() => true)
const payEnabled = await win.getByRole('button', { name: PAY_CASH }).isEnabled().catch(() => false)

await app.close()
try { rmSync(userDataDir, { recursive: true, force: true }) } catch {}

let failed = false
const check = (name, ok, detail = '') => {
  console.log(`  ${ok ? 'OK ' : 'XX '} ${name}${ok ? '' : ` — ${detail}`}`)
  if (!ok) failed = true
}
console.log('Sell-after-close, end-to-end:')
check('a sale after the day is closed succeeds', soldAfterClose)
check('a second close opens at the prior counted (4000)', secondCloseOpening === 4000, `opening=${secondCloseOpening}`)
check('the second session summary counts only the between-closes sale (4000)', secondCloseSales === 4000, `sales=${secondCloseSales}`)
check('the close reports the copy it took', closeBackup?.ok === true, `backup=${JSON.stringify(closeBackup)}`)
check(
  'the copy is on disk and the pill is calm',
  backupStatus?.pillStatus === 'ok' && typeof backupStatus?.lastOk === 'number',
  `status=${JSON.stringify(backupStatus)}`,
)
// A stick may or may not be plugged into the machine running this, so the check is that the close
// named what happened and the stick's recorded time agrees with it — not which one it was.
check(
  'the close says whether the copy reached a stick',
  closeBackup?.usb === 'copied' || closeBackup?.usb === 'absent',
  `usb=${JSON.stringify(closeBackup?.usb)}`,
)
check(
  'the stick time is recorded exactly when a stick took the copy',
  (closeBackup?.usb === 'copied') === (typeof backupStatus?.lastUsb === 'number'),
  `usb=${JSON.stringify(closeBackup?.usb)} lastUsb=${JSON.stringify(backupStatus?.lastUsb)}`,
)
check('no day-closed banner after reload', bannerGone)
check('pay button is enabled', payEnabled)

if (errors.length) { console.log(`\nerrors (${errors.length}):`); for (const e of errors) console.log(`  - ${e}`); failed = true }
else console.log('\nerrors (0)')

if (failed) fail('one or more sell-after-close assertions failed (see above)')
console.log('\nSELL-AFTER-CLOSE E2E PASS')
process.exit(0)
