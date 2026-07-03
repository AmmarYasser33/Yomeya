// PIN lock end-to-end: proves the unlock flow that was previously a stub (the "auth.locked" bug).
// Boots the BUILT app against a FRESH user-data-dir and drives the real UI + IPC bridge:
//   1. Fresh boot (no PIN) → app is unlocked (no lock screen).
//   2. Set a PIN via IPC (allowed the first time, no token needed).
//   3. Open a protected "books" screen (Inventory) → its listItems call is rejected LOCKED →
//      the re-lock link flips the UI to the lock screen.
//   4. Type the PIN on the keypad → settings.unlock mints the Main-side token → app unlocks.
//   5. A protected call now succeeds (the token works).
//   6. Click the sidebar "lock" → settings.lock REVOKES the Main session (not just the UI): the PIN
//      screen returns AND a protected call is now rejected LOCKED (the re-lock regression).
// Run after `npm run build` with the Electron-ABI binary (`npm run rebuild:electron`):
//   node e2e/auth.mjs
import { _electron as electron } from 'playwright'
import { passFirstRun } from './_first-run.mjs'
import { mkdtempSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
const fail = (msg) => { console.error(`AUTH E2E FAIL: ${msg}`); process.exit(1) }

const LOCK_TITLE = 'اكتب الرقم السري' // i18n lock.title — the PIN screen heading
const SALE_NAV = 'البيع' // i18n nav.sale — present in the unlocked shell sidebar
const INVENTORY_NAV = 'الأصناف والمخزون' // i18n nav.inventory — a protected "books" screen
const LOCK_LABEL = 'اقفل الشاشة' // i18n app.lock — the sidebar lock button

const userDataDir = mkdtempSync(join(tmpdir(), 'yomeya-auth-'))
const app = await electron.launch({ args: ['out/main/index.js', `--user-data-dir=${userDataDir}`], env })

// This script deliberately triggers LOCKED rejections (open the books while locked at step 3; a
// protected call after re-lock at step 6). Main logs those via log.error, which always writes to
// stderr, so an `auth.locked`/UNAUTHORIZED line is EXPECTED noise — the functional assertions below
// prove unlock works, so whitelisting it cannot mask a real regression. Any OTHER error still fails.
const EXPECTED_LOCK = /auth\.locked|UNAUTHORIZED/i
const errors = []
app.process().stderr?.on('data', (d) => { const s = String(d); if (/error/i.test(s) && !EXPECTED_LOCK.test(s)) errors.push(`[main] ${s.trim()}`) })
const win = await app.firstWindow()
win.on('pageerror', (e) => { if (!EXPECTED_LOCK.test(e.message)) errors.push(`[pageerror] ${e.message}`) })
win.on('console', (m) => { if (m.type() === 'error' && !EXPECTED_LOCK.test(m.text())) errors.push(`[console] ${m.text()}`) })

await win.waitForLoadState('domcontentloaded')
await win.waitForFunction(() => globalThis.electronTRPC != null, { timeout: 15000 })
await passFirstRun(win) // fresh DB → complete first-run wizard to reach the shell

const ipc = (path, type, input) =>
  win.evaluate(
    ({ path, type, input }) =>
      new Promise((resolve, reject) => {
        const bridge = globalThis.electronTRPC
        const id = (globalThis.__authId = (globalThis.__authId || 0) + 1)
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

// 1. Fresh boot: no PIN → unlocked, no lock screen.
const lockedAtBoot = await win.getByText(LOCK_TITLE).count()
if (lockedAtBoot !== 0) fail('lock screen shown on a fresh DB with no PIN configured')

// 2. Owner sets a PIN (first set is allowed without a token).
await ipc('settings.setPin', 'mutation', { pin: '1234' })

// 3. Open a protected books screen → the protected query is rejected → the re-lock link locks the UI.
await win.locator('nav').getByText(INVENTORY_NAV).click()
const lockAppeared = await win
  .getByText(LOCK_TITLE)
  .waitFor({ state: 'visible', timeout: 10000 })
  .then(() => true)
  .catch(() => false)

// 4. Enter the PIN on the keypad → unlock.
if (lockAppeared) {
  for (const d of ['1', '2', '3', '4']) await win.getByRole('button', { name: d, exact: true }).click()
}
const unlocked = await win
  .getByText(SALE_NAV)
  .first()
  .waitFor({ state: 'visible', timeout: 10000 })
  .then(() => true)
  .catch(() => false)
const lockGone = (await win.getByText(LOCK_TITLE).count()) === 0

// 5. The same protected call now succeeds (token is active).
let created = null
try { created = await ipc('inventory.createItem', 'mutation', { name: 'بعد الفتح', unit: 'قطعة', price: 1000 }) } catch (e) { created = { __error: String(e) } }

// 6. Lock via the sidebar → the Main session must be REVOKED, not merely hidden behind the screen.
//    (The reported regression: the lock screen showed but protected calls kept succeeding.)
await win.locator('nav').getByText(LOCK_LABEL).click()
const reLockAppeared = await win
  .getByText(LOCK_TITLE)
  .waitFor({ state: 'visible', timeout: 10000 })
  .then(() => true)
  .catch(() => false)
let createAfterLock = null
try { createAfterLock = await ipc('inventory.createItem', 'mutation', { name: 'بعد القفل', unit: 'قطعة', price: 1000 }) } catch (e) { createAfterLock = { __error: String(e) } }

await app.close()
try { rmSync(userDataDir, { recursive: true, force: true }) } catch {}

let failed = false
const check = (name, ok, detail = '') => {
  console.log(`  ${ok ? 'OK ' : 'XX '} ${name}${ok ? '' : ` — ${detail}`}`)
  if (!ok) failed = true
}
console.log('PIN lock end-to-end:')
check('fresh boot is unlocked (no PIN)', lockedAtBoot === 0)
check('opening books while locked shows the PIN screen', lockAppeared)
check('keypad PIN unlocks the app', unlocked && lockGone)
check('protected createItem succeeds after unlock', created != null && typeof created.id === 'number', JSON.stringify(created))
check('sidebar lock re-shows the PIN screen', reLockAppeared)
check(
  'protected call is rejected after re-lock (session revoked, not just hidden)',
  createAfterLock != null && typeof createAfterLock.__error === 'string' && /auth\.locked|UNAUTHORIZED/i.test(createAfterLock.__error),
  JSON.stringify(createAfterLock),
)

if (errors.length) { console.log(`\nerrors (${errors.length}):`); for (const e of errors) console.log(`  - ${e}`) ; failed = true }
else console.log('\nerrors (0)')

if (failed) fail('one or more auth assertions failed (see above)')
console.log('\nAUTH E2E PASS')
process.exit(0)
