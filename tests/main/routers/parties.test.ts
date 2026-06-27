// tests/main/routers/parties.test.ts  (credit/mixed-sale portion — more specs appended in later tasks)
import { it, expect, beforeEach, vi } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { __resetTokens } from '../../../src/main/auth/tokens'
import { customers, cashMovements, items, invoices, suppliers, dayCloses, variants } from '../../../src/main/db/schema'
import { purchases, purchaseLines } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'
import { businessDate, now } from '../../../src/main/lib/time'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>

beforeEach(() => {
  db = openDb(':memory:')
  runMigrations(db)
  seed(db)
  __resetTokens()
  // a stocked item and a customer to sell to
  db.insert(items).values({
    branchId: 1, name: 'طقم شاي', searchName: 'طقم شاي', type: 'simple',
    unit: 'قطعة', price: 20000, costAvg: 12000, qty: 10, reorderLevel: 0, isActive: 1,
  }).run()
  db.insert(customers).values({ id: 1, name: 'الحاج سامي', balance: 0 }).run()
  caller = createCaller({ db, token: null }) // optional-PIN: open until a PIN is set
})

const line = { itemId: 1, qty: 1, unitPrice: 23500 }

it('accepts a fully on-credit sale and raises the customer balance, no cash moves', async () => {
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [line], paidCash: 0, onCredit: 23500,
  })
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(23500)
  expect(db.select().from(cashMovements).all()).toHaveLength(0)
})

it('accepts a mixed sale: cash leg moves the drawer, credit leg the book', async () => {
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [line], paidCash: 13500, onCredit: 10000,
  })
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(10000)
  const moves = db.select().from(cashMovements).all()
  expect(moves).toHaveLength(1)
  expect(moves[0].type).toBe('sale_cash')
  expect(moves[0].amount).toBe(13500)
})

it('listCustomerOptions returns all customers incl. zero-balance (which the debtor ledger hides)', async () => {
  // customer id 1 (balance 0) is seeded in beforeEach; listCustomers (balance>0) excludes it.
  expect((await caller.parties.listCustomers()).some((c) => c.id === 1)).toBe(false)
  const opts = await caller.parties.listCustomerOptions()
  const c = opts.find((o) => o.id === 1)
  expect(c).toBeDefined()
  expect(c!.name).toBe('الحاج سامي')
  expect(c!.balance).toBe(0)
})

it('listSupplierOptions returns a freshly created zero-balance supplier (selectable for a first credit purchase)', async () => {
  const { id } = await caller.parties.createSupplier({ name: 'مورد جديد' })
  expect((await caller.parties.listSuppliers()).some((s) => s.id === id)).toBe(false) // debtor ledger hides balance 0
  const opts = await caller.parties.listSupplierOptions()
  expect(opts.some((o) => o.id === id && o.name === 'مورد جديد' && o.balance === 0)).toBe(true)
})

it('rejects a credit sale with no customer', async () => {
  await expect(
    caller.pos.saveSale({
      branchId: 1, lines: [line], paidCash: 0, onCredit: 23500,
    }),
  ).rejects.toThrow()
})

it('rejects when paid_cash + on_credit != total', async () => {
  await expect(
    caller.pos.saveSale({
      branchId: 1, customerId: 1, lines: [line], paidCash: 3000, onCredit: 3000,
    }),
  ).rejects.toThrow()
})

it('lists customers sorted largest-balance-first with derived age', async () => {
  db.insert(customers).values([
    { id: 2, name: 'أم محمد', balance: 27500 },
    { id: 3, name: 'مسدد', balance: 0 },
  ]).run()
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [{ itemId: 1, qty: 1, unitPrice: 45000 }], paidCash: 0, onCredit: 45000,
  })
  const rows = await caller.parties.listCustomers()
  expect(rows[0].name).toBe('الحاج سامي') // 45000, the largest
  expect(rows[0].balance).toBe(45000)
  expect(rows.map((r) => r.id)).not.toContain(3) // settled customers are hidden from the ledger list
})

it('creates a customer at zero balance', async () => {
  const { id } = await caller.parties.createCustomer({ name: 'زبون جديد', phone: '0100 000 0000' })
  const c = await caller.parties.getCustomer({ id })
  expect(c.name).toBe('زبون جديد')
  expect(c.balance).toBe(0)
  expect(c.phone).toBe('0100 000 0000')
})

it('builds a chronological statement with a running balance', async () => {
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [{ itemId: 1, qty: 1, unitPrice: 32000 }], paidCash: 0, onCredit: 32000,
  })
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [{ itemId: 1, qty: 1, unitPrice: 23000 }], paidCash: 0, onCredit: 23000,
  })
  await caller.parties.collect({ customerId: 1, amount: 10000 })
  const st = await caller.parties.customerStatement({ id: 1 })
  expect(st).toHaveLength(3)
  expect(st[0].kind).toBe('credit_sale')
  expect(st[2].kind).toBe('payment')
  expect(st[2].amount).toBe(-10000)
  expect(st[2].runningBalance).toBe(45000) // 32000 + 23000 - 10000
})

it('collect writes a customer_payment movement and lowers the balance (partial = norm)', async () => {
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [{ itemId: 1, qty: 1, unitPrice: 45000 }], paidCash: 0, onCredit: 45000,
  })
  const { movementId } = await caller.parties.collect({ customerId: 1, amount: 30000, note: 'سداد جزئي' })
  expect(movementId).toBeGreaterThan(0)
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(15000)
  const mv = db.select().from(cashMovements).where(eq(cashMovements.id, movementId)).get()!
  expect(mv.type).toBe('customer_payment')
  expect(mv.amount).toBe(30000)
})

it('collect rejects a non-positive amount', async () => {
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [{ itemId: 1, qty: 1, unitPrice: 45000 }], paidCash: 0, onCredit: 45000,
  })
  await expect(caller.parties.collect({ customerId: 1, amount: 0 })).rejects.toThrow()
})

it('collect rejects an unknown customer', async () => {
  await expect(caller.parties.collect({ customerId: 999, amount: 5000 })).rejects.toThrow()
})

it('derives ageDays from the oldest still-open invoice after a partial collection (real DB)', async () => {
  // Insert two dated credit invoices directly (35 and 10 days old), bypassing now()-stamped saveSale.
  const day = 86_400_000
  const t35 = Date.now() - 35 * day
  const t10 = Date.now() - 10 * day
  db.insert(invoices).values([
    { branchId: 1, no: 101, kind: 'sale', customerId: 1, subtotal: 32000, total: 32000, paidCash: 0, onCredit: 32000, createdAt: t35 },
    { branchId: 1, no: 102, kind: 'sale', customerId: 1, subtotal: 23000, total: 23000, paidCash: 0, onCredit: 23000, createdAt: t10 },
  ]).run()
  db.update(customers).set({ balance: 55000 }).where(eq(customers.id, 1)).run()
  // Collect 40000: clears the 35-day invoice (32000) and 8000 of the 10-day one -> oldest open is now 10 days.
  await caller.parties.collect({ customerId: 1, amount: 40000 })
  const rows = await caller.parties.listCustomers()
  const sami = rows.find((r) => r.id === 1)!
  expect(sami.balance).toBe(15000)
  expect(sami.ageDays).toBe(10) // oldest still-open invoice is the 10-day one, the 35-day one is cleared
})

it('collect is atomic: a mid-transaction failure leaves no movement and no balance change', async () => {
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [{ itemId: 1, qty: 1, unitPrice: 45000 }], paidCash: 0, onCredit: 45000,
  })
  const before = db.select().from(cashMovements).all().length
  // Force the balance write to fail mid-txn by stubbing addToCustomerBalance to throw.
  const cashCore = await import('../../../src/main/lib/cash-core')
  const spy = vi.spyOn(cashCore, 'addToCustomerBalance').mockImplementation(() => { throw new Error('boom') })
  await expect(caller.parties.collect({ customerId: 1, amount: 30000 })).rejects.toThrow()
  spy.mockRestore()
  expect(db.select().from(cashMovements).all().length).toBe(before) // movement rolled back with the txn
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(45000) // unchanged
})

// Credit/mixed returns route credit-first to the book, the remainder to cash.

it('full credit return: shrinks the book, no cash leaves the drawer', async () => {
  await caller.pos.saveSale({ branchId: 1, customerId: 1, paidCash: 0, onCredit: 40000,
    lines: [{ itemId: 1, qty: 2, unitPrice: 20000 }] })
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(40000)

  const { invoice } = await caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 2 }] })
  expect(invoice.total).toBe(-40000)
  expect(invoice.onCredit).toBe(-40000)        // whole refund routed to the book
  expect(invoice.paidCash).toBe(0)
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(0)
  expect(db.select().from(cashMovements).where(eq(cashMovements.type, 'return_refund')).all()).toHaveLength(0)

  const stmt = await caller.parties.customerStatement({ id: 1 })
  expect(stmt.find((l) => l.kind === 'credit_return')!.amount).toBe(-40000)
  expect(stmt.at(-1)!.runningBalance).toBe(0)  // sale +40000 then return -40000 (order-independent)
})

it('mixed return: credit part shrinks the book FIRST, the rest refunds cash', async () => {
  await caller.pos.saveSale({ branchId: 1, customerId: 1, paidCash: 15000, onCredit: 25000,
    lines: [{ itemId: 1, qty: 2, unitPrice: 20000 }] })
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(25000)

  const { invoice } = await caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 2 }] })
  expect(invoice.onCredit).toBe(-25000)        // credit-first: caps at the 25000 outstanding
  expect(invoice.paidCash).toBe(-15000)        // remainder as cash
  expect(invoice.total).toBe(-40000)           // CHECK paidCash + on_credit = total holds
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(0)
  expect(db.select().from(cashMovements).where(eq(cashMovements.type, 'return_refund')).get()!.amount).toBe(15000)
})

it('partial returns cap credit at the outstanding amount, then spill to cash', async () => {
  await caller.pos.saveSale({ branchId: 1, customerId: 1, paidCash: 40000, onCredit: 20000,
    lines: [{ itemId: 1, qty: 3, unitPrice: 20000 }] })          // total 60000
  // first return (2 units -> 40000): 20000 exhausts the credit, 20000 spills to cash
  const r1 = (await caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 2 }] })).invoice
  expect(r1.onCredit).toBe(-20000)
  expect(r1.paidCash).toBe(-20000)
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(0)
  // second return (1 unit -> 20000): no credit remains, all cash
  const r2 = (await caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 1 }] })).invoice
  expect(r2.onCredit).toBe(0)
  expect(r2.paidCash).toBe(-20000)
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(0)   // unchanged
  const refunds = db.select().from(cashMovements).where(eq(cashMovements.type, 'return_refund')).all()
  expect(refunds.reduce((s, m) => s + m.amount, 0)).toBe(40000) // 20000 + 20000
})

it('lists suppliers largest-balance-first with no aging badge data', async () => {
  db.insert(suppliers).values([
    { id: 1, name: 'مخزن النور للجملة', balance: 87500 },
    { id: 2, name: 'شركة الدلتا', balance: 23000 },
    { id: 3, name: 'معرض السلام', balance: 0 },
  ]).run()
  const rows = await caller.parties.listSuppliers()
  expect(rows[0].name).toBe('مخزن النور للجملة')
  expect(rows[0].ageDays).toBe(0) // suppliers carry no aging badge
  expect(rows.map((r) => r.id)).not.toContain(3) // settled hidden
})

it('creates a supplier and pays it down (partial)', async () => {
  const { id } = await caller.parties.createSupplier({ name: 'مورد جديد' })
  db.update(suppliers).set({ balance: 87500 }).where(eq(suppliers.id, id)).run()
  const { movementId } = await caller.parties.pay({ supplierId: id, amount: 50000, note: 'دفعة' })
  expect(db.select().from(suppliers).where(eq(suppliers.id, id)).get()!.balance).toBe(37500)
  const mv = db.select().from(cashMovements).where(eq(cashMovements.id, movementId)).get()!
  expect(mv.type).toBe('supplier_payment')
  expect(mv.amount).toBe(50000)
})

it('pay rejects non-positive amount and unknown supplier', async () => {
  db.insert(suppliers).values({ id: 5, name: 'م', balance: 10000 }).run()
  await expect(caller.parties.pay({ supplierId: 5, amount: 0 })).rejects.toThrow()
  await expect(caller.parties.pay({ supplierId: 999, amount: 1000 })).rejects.toThrow()
})

it('listSuppliers reports ageDays = 0 (suppliers carry no aging badge) on real DB data', async () => {
  const { id } = await caller.parties.createSupplier({ name: 'مخزن النور', phone: '0100 700 1122' })
  db.update(suppliers).set({ balance: 87500 }).where(eq(suppliers.id, id)).run()
  const rows = await caller.parties.listSuppliers()
  const sup = rows.find((r) => r.id === id)!
  expect(sup.balance).toBe(87500)
  expect(sup.ageDays).toBe(0) // supplier rows never reconstruct aging
  expect(sup.phone).toBe('0100 700 1122')
})

it('pay is atomic: a mid-transaction failure leaves no movement and no balance change', async () => {
  // Spy approach does not intercept because addToSupplierBalance is called via its local binding
  // within the same module. Use the day-lock fallback: close today's business date so
  // recordMovement's internal assertDayOpen throws 'close.dayLocked', rolling back the whole txn.
  db.insert(suppliers).values({ id: 8, name: 'مورد', balance: 87500 }).run()
  const before = db.select().from(cashMovements).all().length
  const bd = businessDate(now())
  db.insert(dayCloses).values({ branchId: 1, businessDate: bd, opening: 0, expected: 0, counted: 0, diff: 0, createdAt: now() }).run()
  await expect(caller.parties.pay({ supplierId: 8, amount: 50000 })).rejects.toThrow()
  expect(db.select().from(cashMovements).all().length).toBe(before) // movement rolled back with the txn
  expect(db.select().from(suppliers).where(eq(suppliers.id, 8)).get()!.balance).toBe(87500) // unchanged
})

// savePurchase: weighted-average cost update + bulk-to-base conversion, all inside one atomic txn.

it('updates weighted-average cost and qty per purchase line inside one txn', async () => {
  // item id 1 from beforeEach: qty 10, costAvg 12000
  // buy 10 @ 13000 each -> total 130000 -> newAvg = (10*12000 + 10*13000)/20 = 12500
  await caller.parties.savePurchase({
    branchId: 1, lines: [{ itemId: 1, qty: 10, lineTotal: 130000 }],
    total: 130000, paidCash: 130000, onCredit: 0,
  } as any)
  const it1 = db.select().from(items).where(eq(items.id, 1)).get()!
  expect(it1.qty).toBe(20)
  expect(it1.costAvg).toBe(12500)
  const moves = db.select().from(cashMovements).all()
  expect(moves.some((m) => m.type === 'purchase_cash' && m.amount === 130000)).toBe(true)
})

it('uses incoming cost as the new average when current qty is zero', async () => {
  db.update(items).set({ qty: 0, costAvg: 9999 }).where(eq(items.id, 1)).run()
  await caller.parties.savePurchase({
    branchId: 1, lines: [{ itemId: 1, qty: 5, lineTotal: 20000 }],
    total: 20000, paidCash: 20000, onCredit: 0,
  } as any)
  const it1 = db.select().from(items).where(eq(items.id, 1)).get()!
  expect(it1.costAvg).toBe(4000) // 20000/5, incoming wins
  expect(it1.qty).toBe(5)
})

it('savePurchase targets the VARIANT (qty + weighted-avg cost), leaving the parent item untouched', async () => {
  db.insert(items).values({
    id: 50, branchId: 1, name: 'تيشيرت', searchName: 'تيشيرت', type: 'model',
    unit: 'قطعة', price: 0, costAvg: 0, qty: 0, reorderLevel: 0, isActive: 1,
  }).run()
  db.insert(variants).values({ id: 9, itemId: 50, size: 'L', color: 'أحمر', costAvg: 10000, qty: 4 }).run()
  // buy 6 @ 12000 -> newAvg = (4*10000 + 6*12000)/10 = 11200
  await caller.parties.savePurchase({
    branchId: 1, lines: [{ variantId: 9, qty: 6, lineTotal: 72000 }],
    total: 72000, paidCash: 72000, onCredit: 0,
  } as any)
  const v = db.select().from(variants).where(eq(variants.id, 9)).get()!
  expect(v.qty).toBe(10)
  expect(v.costAvg).toBe(11200)
  const parent = db.select().from(items).where(eq(items.id, 50)).get()!
  expect(parent.qty).toBe(0)      // parent item NOT decremented/averaged
  expect(parent.costAvg).toBe(0)
})

it('converts bulk units to base before averaging', async () => {
  // item with bulkFactor 12; current qty 0
  db.insert(items).values({
    id: 2, branchId: 1, name: 'شاي', searchName: 'شاي', type: 'simple',
    unit: 'علبة', bulkUnit: 'كرتونة', bulkFactor: 12, price: 4000, costAvg: 0, qty: 0, reorderLevel: 0, isActive: 1,
  }).run()
  // buy 2 cartons, total 28800 -> 24 pieces @ 1200/piece (paid cash: this spec exercises
  // bulk-to-base conversion, so it funds with cash to satisfy the credit-needs-supplier refine)
  await caller.parties.savePurchase({
    branchId: 1, lines: [{ itemId: 2, qty: 2, lineTotal: 28800 }],
    total: 28800, paidCash: 28800, onCredit: 0,
  } as any)
  const it2 = db.select().from(items).where(eq(items.id, 2)).get()!
  expect(it2.qty).toBe(24)
  expect(it2.costAvg).toBe(1200)
})

it('raises the supplier balance for a credit purchase', async () => {
  db.insert(suppliers).values({ id: 7, name: 'مخزن', balance: 0 }).run()
  await caller.parties.savePurchase({
    branchId: 1, supplierId: 7, lines: [{ itemId: 1, qty: 1, lineTotal: 13000 }],
    total: 13000, paidCash: 0, onCredit: 13000,
  } as any)
  expect(db.select().from(suppliers).where(eq(suppliers.id, 7)).get()!.balance).toBe(13000)
})

it('reserves no counter and writes nothing when a line references a missing item (atomicity)', async () => {
  const before = db.select().from(purchases).all().length
  await expect(caller.parties.savePurchase({
    branchId: 1, lines: [{ itemId: 4242, qty: 1, lineTotal: 1000 }],
    total: 1000, paidCash: 1000, onCredit: 0,
  } as any)).rejects.toThrow()
  expect(db.select().from(purchases).all().length).toBe(before)
  expect(db.select().from(purchaseLines).all()).toHaveLength(0)
  expect(db.select().from(cashMovements).all()).toHaveLength(0)
})

it('rejects when paid_cash + on_credit != total and when credit has no supplier', async () => {
  await expect(caller.parties.savePurchase({
    branchId: 1, lines: [{ itemId: 1, qty: 1, lineTotal: 13000 }],
    total: 13000, paidCash: 3000, onCredit: 3000,
  } as any)).rejects.toThrow()
  await expect(caller.parties.savePurchase({
    branchId: 1, lines: [{ itemId: 1, qty: 1, lineTotal: 13000 }],
    total: 13000, paidCash: 0, onCredit: 13000,
  } as any)).rejects.toThrow()
})
