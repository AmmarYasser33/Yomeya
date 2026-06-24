// Plan 2 (books) end-to-end validation: boots the BUILT app against a FRESH user-data-dir
// and drives the real money flows through the electron-trpc bridge + SQLite — the path the
// 186 unit tests bypass (they call the router via createCaller). Proves the parties/cash IPC
// surface, atomic writes, weighted-average cost, and the cash sign convention work in the
// shipped app. Run after `npm run build` with the Electron-ABI native binary
// (`npm run rebuild:electron`):
//   node e2e/plan2.mjs
import { _electron as electron } from 'playwright'
import { mkdtempSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE // VS Code sets this; it makes Electron run as plain Node

const fail = (msg) => {
  console.error(`PLAN2 E2E FAIL: ${msg}`)
  process.exit(1)
}

const userDataDir = mkdtempSync(join(tmpdir(), 'yomeya-e2e-')) // fresh DB → no PIN, protected procs open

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

// Drive the whole Plan-2 money sequence over the real bridge. Inputs go on the wire in
// superjson shape ({json}); replies arrive as result.data (superjson) → read `.json`.
const out = await win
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
    // stocked item: qty 10 @ costAvg 12000
    const item = await call('inventory.createItem', 'mutation', {
      name: 'صنف اختبار', unit: 'قطعة', price: 20000, costAvg: 12000, qty: 10,
    })
    r.itemId = item.id
    // supplier + credit purchase of 10 @ 13000/unit -> weighted-avg (10*12000+10*13000)/20 = 12500, qty 20
    const sup = await call('parties.createSupplier', 'mutation', { name: 'مورد اختبار' })
    await call('parties.savePurchase', 'mutation', {
      branchId: 1, supplierId: sup.id, lines: [{ itemId: item.id, qty: 10, lineTotal: 130000 }],
      total: 130000, paidCash: 0, onCredit: 130000,
    })
    r.itemAfterPurchase = await call('inventory.getItem', 'query', { id: item.id })
    r.supAfterPurchase = await call('parties.getSupplier', 'query', { id: sup.id })
    // customer + credit sale 1 @ 20000
    const cust = await call('parties.createCustomer', 'mutation', { name: 'عميل اختبار', phone: '0100 000 0000' })
    const sale = await call('pos.saveSale', 'mutation', {
      branchId: 1, customerId: cust.id, lines: [{ itemId: item.id, qty: 1, unitPrice: 20000 }],
      paidCash: 0, onCredit: 20000,
    })
    r.saleOnCredit = sale.invoice.onCredit
    r.custAfterSale = await call('parties.getCustomer', 'query', { id: cust.id })
    // partial collection 5000 -> balance 15000
    await call('parties.collect', 'mutation', { customerId: cust.id, amount: 5000 })
    r.custAfterCollect = await call('parties.getCustomer', 'query', { id: cust.id })
    r.statement = await call('parties.customerStatement', 'query', { id: cust.id })
    // pay supplier 30000 -> balance 100000
    await call('parties.pay', 'mutation', { supplierId: sup.id, amount: 30000 })
    r.supAfterPay = await call('parties.getSupplier', 'query', { id: sup.id })
    // expense 4100
    await call('cash.recordExpense', 'mutation', { amount: 4100, category: 'electricity', note: 'فاتورة كهربا' })
    r.itemFinal = await call('inventory.getItem', 'query', { id: item.id })
    // drawer: +5000 (collect) -30000 (pay) -4100 (expense) = -29100 (sign convention end-to-end)
    r.drawer = await call('cash.drawerBalance', 'query', undefined)
    return r
  })
  .catch((e) => ({ __error: String(e) }))

let shotPath = null
try {
  const buf = await win.screenshot()
  shotPath = '.superpowers/sdd/e2e-plan2-shot.png' // gitignored scratch — never committed
  writeFileSync(shotPath, buf)
} catch {
  shotPath = null
}

await app.close()
try { rmSync(userDataDir, { recursive: true, force: true }) } catch {}

if (out.__error) fail(`round-trip error: ${out.__error}`)

let failed = false
const check = (name, actual, want) => {
  const ok = JSON.stringify(actual) === JSON.stringify(want)
  console.log(`  ${ok ? 'OK ' : 'XX '} ${name} = ${JSON.stringify(actual)}${ok ? '' : ` (want ${JSON.stringify(want)})`}`)
  if (!ok) failed = true
}

console.log('Plan 2 end-to-end (real IPC + SQLite):')
check('item qty after purchase', out.itemAfterPurchase?.qty, 20)
check('item costAvg after purchase (weighted-avg)', out.itemAfterPurchase?.costAvg, 12500)
check('supplier balance after credit purchase', out.supAfterPurchase?.balance, 130000)
check('sale invoice onCredit', out.saleOnCredit, 20000)
check('customer balance after credit sale', out.custAfterSale?.balance, 20000)
check('customer balance after partial collect', out.custAfterCollect?.balance, 15000)
check('statement length', out.statement?.length, 2)
check('statement[0] kind', out.statement?.[0]?.kind, 'credit_sale')
check('statement[0] amount', out.statement?.[0]?.amount, 20000)
check('statement[1] kind', out.statement?.[1]?.kind, 'payment')
check('statement[1] amount (negative)', out.statement?.[1]?.amount, -5000)
check('statement[1] runningBalance', out.statement?.[1]?.runningBalance, 15000)
check('supplier balance after pay', out.supAfterPay?.balance, 100000)
check('item qty after sale', out.itemFinal?.qty, 19)
check('item costAvg unchanged by sale', out.itemFinal?.costAvg, 12500)
check('drawer balance (sign convention)', out.drawer?.piastres, -29100)

if (errors.length > 0) {
  console.log(`errors (${errors.length}):`)
  for (const e of errors) console.log(`  - ${e}`)
  failed = true
} else {
  console.log('errors (0)')
}
if (shotPath) console.log(`screenshot: ${shotPath}`)

if (failed) fail('one or more Plan-2 assertions failed (see above)')
console.log('PLAN2 E2E PASS')
process.exit(0)
