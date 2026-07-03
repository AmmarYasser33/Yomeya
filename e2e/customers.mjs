// Validates the Customers-page fixes end-to-end in the BUILT app:
//   1. Creating a customer gives feedback — a success toast — and selects them (their statement opens),
//      where before a new zero-balance customer silently vanished (the ledger lists only debtors).
//   2. A zero-balance customer is REACHABLE via search even though the debtor ledger omits them.
// Run after `npm run build` with the Electron-ABI binary (`npm run rebuild:electron`):
//   node e2e/customers.mjs
import { _electron as electron } from 'playwright'
import { passFirstRun } from './_first-run.mjs'
import { mkdtempSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
const fail = (msg) => { console.error(`CUSTOMERS E2E FAIL: ${msg}`); process.exit(1) }

const NAV = 'دفتر العملاء'           // nav.customers
const NEW = 'عميل جديد'              // parties.newCustomer
const NAME_LABEL = 'الاسم'           // parties.name
const SAVE = 'سجّل العميل'           // parties.saveCustomer
const CREATED = 'اتسجل العميل'       // parties.customerCreated (toast)
const SEARCH = 'دوّر على أي عميل بالاسم أو التليفون' // parties.searchCustomers
const TAB_ALL = 'كل العملاء'         // parties.tabAll
const TAB_DEBTORS = 'اللي عليهم فلوس' // parties.tabDebtors
const A = 'سمير'
const B = 'منى'

const userDataDir = mkdtempSync(join(tmpdir(), 'yomeya-cust-'))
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

async function createCustomer(name) {
  await win.getByRole('button', { name: NEW }).click()
  await win.getByLabel(NAME_LABEL, { exact: true }).fill(name)
  await win.getByRole('button', { name: SAVE }).click()
}

// 1. Create A → toast + their statement opens (selected).
await createCustomer(A)
const toastShown = await win.getByText(CREATED).first().waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)
const statementShowsA = await win.getByRole('heading', { level: 2 }).filter({ hasText: A }).waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)

// 2. Create B → B becomes selected; A (zero balance) is now neither selected nor in the debtor ledger.
await createCustomer(B)
await win.getByRole('heading', { level: 2 }).filter({ hasText: B }).waitFor({ state: 'visible', timeout: 8000 }).catch(() => {})
const aHiddenBeforeSearch = (await win.getByText(A, { exact: true }).count()) === 0

// 3. The "all customers" tab lists the zero-balance A directly — no search needed.
await win.getByRole('button', { name: TAB_ALL }).click()
const aShownInAllTab = await win.getByText(A, { exact: true }).first().waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)

// 4. Back on the debtor tab, search still reaches the zero-balance A.
await win.getByRole('button', { name: TAB_DEBTORS }).click()
await win.getByPlaceholder(SEARCH).fill(A)
const aFoundBySearch = await win.getByText(A, { exact: true }).first().waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)

await app.close()
try { rmSync(userDataDir, { recursive: true, force: true }) } catch {}

let failed = false
const check = (name, ok) => { console.log(`  ${ok ? 'OK ' : 'XX '} ${name}`); if (!ok) failed = true }
console.log('Customers page — create feedback + zero-balance reachability:')
check('creating a customer shows a success toast', toastShown)
check('the new customer is selected (statement opens)', statementShowsA)
check('a zero-balance customer is hidden from the debtor ledger by default', aHiddenBeforeSearch)
check('the "all customers" tab lists the zero-balance customer', aShownInAllTab)
check('search reaches the zero-balance customer', aFoundBySearch)

if (errors.length) { console.log(`\nerrors (${errors.length}):`); for (const e of errors) console.log(`  - ${e}`); failed = true }
else console.log('\nerrors (0)')

if (failed) fail('one or more customers assertions failed (see above)')
console.log('\nCUSTOMERS E2E PASS')
process.exit(0)
