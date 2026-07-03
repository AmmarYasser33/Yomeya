// Validates the Suppliers-page fixes end-to-end in the BUILT app:
//   1. Creating a supplier gives feedback — a success toast — and selects them (their statement opens),
//      where before a new zero-balance supplier silently vanished (the ledger lists only who you owe).
//   2. A zero-balance supplier is REACHABLE via the "all suppliers" tab and via search, even though the
//      payable ledger omits them.
//   3. Clicking a supplier card opens their statement (the left pane was a dead placeholder before).
// Run after `npm run build` with the Electron-ABI binary (`npm run rebuild:electron`):
//   node e2e/suppliers.mjs
import { _electron as electron } from 'playwright'
import { passFirstRun } from './_first-run.mjs'
import { mkdtempSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
const fail = (msg) => { console.error(`SUPPLIERS E2E FAIL: ${msg}`); process.exit(1) }

const NAV = 'الموردون'                // nav.suppliers
const NEW = 'مورد جديد'               // parties.newSupplier
const NAME_LABEL = 'الاسم'            // parties.name
const SAVE = 'سجّل المورد'            // parties.saveSupplier
const CREATED = 'اتسجل المورد'        // parties.supplierCreated (toast)
const SEARCH = 'دوّر على أي مورد بالاسم أو التليفون' // parties.searchSuppliers
const TAB_ALL = 'كل الموردين'         // parties.tabAllSuppliers
const TAB_PAYABLES = 'اللي ليهم فلوس' // parties.tabPayables
const STATEMENT = 'كشف حساب'          // parties.statementTitle
const A = 'مخزن النور'
const B = 'تاجر الجملة'

const userDataDir = mkdtempSync(join(tmpdir(), 'yomeya-supp-'))
const app = await electron.launch({ args: ['out/main/index.js', `--user-data-dir=${userDataDir}`], env })
const errors = []
app.process().stderr?.on('data', (d) => { const s = String(d); if (/error|constraint/i.test(s)) errors.push(`[main] ${s.trim()}`) })
const win = await app.firstWindow()
win.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`))
win.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${m.text()}`) })

await win.waitForLoadState('domcontentloaded')
await win.waitForFunction(() => globalThis.electronTRPC != null, { timeout: 15000 })
await passFirstRun(win) // fresh DB → complete first-run wizard to reach the shell

await win.locator('nav').getByText(NAV).click()

async function createSupplier(name) {
  await win.getByRole('button', { name: NEW }).click()
  await win.getByLabel(NAME_LABEL, { exact: true }).fill(name)
  await win.getByRole('button', { name: SAVE }).click()
}

// 1. Create A → toast + their statement opens (selected).
await createSupplier(A)
const toastShown = await win.getByText(CREATED).first().waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)
const statementShowsA = await win.getByRole('heading', { level: 2 }).filter({ hasText: A }).waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)

// 2. Create B → B becomes selected; A (zero balance) is now neither selected nor in the payable ledger.
await createSupplier(B)
await win.getByRole('heading', { level: 2 }).filter({ hasText: B }).waitFor({ state: 'visible', timeout: 8000 }).catch(() => {})
const aHiddenBeforeSearch = (await win.getByText(A, { exact: true }).count()) === 0

// 3. The "all suppliers" tab lists the zero-balance A directly — no search needed.
await win.getByRole('button', { name: TAB_ALL }).click()
const aShownInAllTab = await win.getByText(A, { exact: true }).first().waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)

// 4. Clicking the card opens A's statement (the left pane is no longer a dead placeholder).
await win.getByText(A, { exact: true }).first().click()
const cardOpensStatement = await win.getByRole('heading', { level: 2 }).filter({ hasText: `${STATEMENT} — ${A}` }).waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)

// 5. Back on the payables tab, search still reaches the zero-balance A.
await win.getByRole('button', { name: TAB_PAYABLES }).click()
await win.getByPlaceholder(SEARCH).fill(A)
const aFoundBySearch = await win.getByText(A, { exact: true }).first().waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)

await app.close()
try { rmSync(userDataDir, { recursive: true, force: true }) } catch {}

let failed = false
const check = (name, ok) => { console.log(`  ${ok ? 'OK ' : 'XX '} ${name}`); if (!ok) failed = true }
console.log('Suppliers page — create feedback + zero-balance reachability + statement:')
check('creating a supplier shows a success toast', toastShown)
check('the new supplier is selected (statement opens)', statementShowsA)
check('a zero-balance supplier is hidden from the payable ledger by default', aHiddenBeforeSearch)
check('the "all suppliers" tab lists the zero-balance supplier', aShownInAllTab)
check('clicking a supplier card opens its statement', cardOpensStatement)
check('search reaches the zero-balance supplier', aFoundBySearch)

if (errors.length) { console.log(`\nerrors (${errors.length}):`); for (const e of errors) console.log(`  - ${e}`); failed = true }
else console.log('\nerrors (0)')

if (failed) fail('one or more suppliers assertions failed (see above)')
console.log('\nSUPPLIERS E2E PASS')
process.exit(0)
