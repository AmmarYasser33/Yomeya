// tests/main/routers/close.test.ts
import { it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mkdtempSync, rmSync, existsSync, readdirSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { cashMovements, appMeta, invoices, invoiceLines, items } from '../../../src/main/db/schema'
import { sessionSummary, __setCloseBackup } from '../../../src/main/routers/close'
import * as backup from '../../../src/main/services/backup'
import { isNotNull, eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
let tmp: string
beforeEach(async () => {
  // Point the backup engine at a throwaway root: a close that takes a real copy must never write
  // into the developer's own backup folder.
  tmp = mkdtempSync(join(tmpdir(), 'yomeya-close-'))
  backup.__setBackupConfig({ root: tmp, livePath: join(tmp, 'live.db'), detectUsb: async () => null })
  db = openDb(':memory:'); runMigrations(db); seed(db); caller = createCaller({ db, token: null })
  await caller.cash.deposit({ amount: 50000 })
})
afterEach(() => {
  __setCloseBackup(null)
  try { rmSync(tmp, { recursive: true, force: true }) } catch { /* the snapshot handle may linger on Windows */ }
})

const localSnapshots = (): string[] =>
  existsSync(join(tmp, 'local')) ? readdirSync(join(tmp, 'local')).filter((f) => f.endsWith('.db')) : []

it('computes the expected drawer for an open day', async () => {
  const exp = await caller.close.getExpected()
  expect(exp.opening).toBe(0)        // no prior close
  expect(exp.expected).toBe(50000)   // opening 0 + in 50000
  expect(exp.breakdown.in).toBe(50000)
})

it('closes the day: links movements, records a diff adjustment, carries forward', async () => {
  const { dayClose } = await caller.close.closeDay({ counted: 49500, note: 'عجز بسيط' }) // عجز 500
  expect(dayClose.expected).toBe(50000)
  expect(dayClose.counted).toBe(49500)
  expect(dayClose.diff).toBe(-500)
  // the open movements are now linked
  expect(db.select().from(cashMovements).where(isNotNull(cashMovements.dayCloseId)).all().length).toBeGreaterThan(0)
  // a close_adjustment was posted for the diff
  const adj = db.select().from(cashMovements).all().find((m) => m.type === 'close_adjustment')!
  expect(adj.amount).toBe(-500) // signed reversal-style; note required
  // last close reflects it
  expect((await caller.close.lastClose())!.counted).toBe(49500)
})

it('expected after a close carries the prior counted as opening (post-close deposit allowed)', async () => {
  await caller.close.closeDay({ counted: 50000 })
  await caller.cash.deposit({ amount: 10000 }) // a post-close deposit is no longer gated
  const exp = await caller.close.getExpected()
  expect(exp.opening).toBe(50000)
  expect(exp.expected).toBe(60000)
})

it('exactly-zero diff posts no adjustment', async () => {
  await caller.close.closeDay({ counted: 50000 })
  expect(db.select().from(cashMovements).all().some((m) => m.type === 'close_adjustment')).toBe(false)
})

it('allows a second close on the same day, opening at the prior counted (sessions)', async () => {
  await caller.close.closeDay({ counted: 50000 })
  await caller.cash.deposit({ amount: 8000 })
  const { dayClose } = await caller.close.closeDay({ counted: 58000 })
  expect(dayClose.opening).toBe(50000)
  expect(dayClose.expected).toBe(58000)
  expect(dayClose.diff).toBe(0)
})

it('writes the light drawer invariant result to app_meta on close', async () => {
  await caller.close.closeDay({ counted: 49500, note: 'عجز' }) // diff -500 posts a close_adjustment
  const row = db.select().from(appMeta).where(eq(appMeta.key, 'last_close_invariant_ok')).get()!
  expect(row.value).toBe('1') // drawer still equals Σ signed movements (the adjustment balances it)
})

it('sessionSummary: window is (fromMs, toMs] — excludes the low boundary, includes the high', () => {
  db.insert(invoices).values({ branchId: 1, no: 1, kind: 'sale', subtotal: 1000, total: 1000, paidCash: 1000, onCredit: 0, createdAt: 100 }).run()
  db.insert(invoices).values({ branchId: 1, no: 2, kind: 'sale', subtotal: 2000, total: 2000, paidCash: 2000, onCredit: 0, createdAt: 200 }).run()
  db.insert(invoices).values({ branchId: 1, no: 3, kind: 'sale', subtotal: 3000, total: 3000, paidCash: 3000, onCredit: 0, createdAt: 300 }).run()
  const s = sessionSummary(db, 100, 300)
  expect(s.sales).toBe(5000)      // the 100 invoice is excluded (not > fromMs); 200 + 300 remain
  expect(s.invoiceCount).toBe(2)
})

it('sessionSummary: gross profit derives from qty × unitCost of lines in the window', () => {
  const inv = db.insert(invoices).values({ branchId: 1, no: 10, kind: 'sale', subtotal: 5000, total: 5000, paidCash: 5000, onCredit: 0, createdAt: 150 }).returning({ id: invoices.id }).get()
  db.insert(invoiceLines).values({ invoiceId: inv.id, description: 'x', qty: 2, unitPrice: 2500, unitCost: 1500, total: 5000 }).run()
  const s = sessionSummary(db, 0, 200)
  expect(s.grossProfit).toBe(2000) // 5000 sales − 3000 cogs
})

it('sessionSummary: newCredit sums onCredit for invoices in the window', () => {
  db.insert(invoices).values({ branchId: 1, no: 11, kind: 'sale', subtotal: 1200, total: 1200, paidCash: 0, onCredit: 1200, createdAt: 150 }).run()
  const s = sessionSummary(db, 0, 200)
  expect(s.newCredit).toBe(1200)
})

it('sessionSummary: expenses come only from type=expense movements, not sale_cash', () => {
  db.insert(cashMovements).values({ branchId: 1, type: 'expense', amount: 800, createdAt: 150 }).run()
  db.insert(cashMovements).values({ branchId: 1, type: 'sale_cash', amount: 5000, createdAt: 150 }).run()
  const s = sessionSummary(db, 0, 200)
  expect(s.expenses).toBe(800)
})

it('sessionSummary: sales are net of returns (negative return totals)', () => {
  db.insert(invoices).values({ branchId: 1, no: 20, kind: 'sale', subtotal: 5000, total: 5000, paidCash: 5000, onCredit: 0, createdAt: 150 }).run()
  db.insert(invoices).values({ branchId: 1, no: 20, kind: 'return', subtotal: -1500, total: -1500, paidCash: -1500, onCredit: 0, createdAt: 160 }).run()
  const s = sessionSummary(db, 0, 200)
  expect(s.sales).toBe(3500)
})

it('two closes the same day: the 2nd session excludes the between-closes sale that predates it and includes only the sale after the 1st close', async () => {
  vi.useFakeTimers()
  try {
    db.insert(items).values({ branchId: 1, name: 'شاي', searchName: 'شاي', type: 'simple', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 10 }).run()
    const { invoice: inv1 } = await caller.pos.saveSale({
      branchId: 1, onCredit: 0, paidCash: 4000, lines: [{ itemId: 1, qty: 1, unitPrice: 4000 }],
    })
    const r1 = await caller.close.closeDay({ counted: 54000 })
    expect(r1.summary.sales).toBe(inv1.total)

    vi.advanceTimersByTime(2000)
    db.insert(invoices).values({
      branchId: 1, no: 2, kind: 'sale', subtotal: 4000, total: 4000, paidCash: 4000, onCredit: 0,
      createdAt: r1.dayClose.createdAt + 1000,
    }).run()

    const r2 = await caller.close.closeDay({ counted: 54000 })
    expect(r2.summary.sales).toBe(4000)      // only the between-closes sale — the 1st session's sale is excluded
    expect(r2.summary.invoiceCount).toBe(1)
  } finally {
    vi.useRealTimers()
  }
})

// --- the close ritual takes the copy -----------------------------------------------------------
// Backups were a button nobody presses, so the one moment the owner is guaranteed to be at the
// machine and done for the session is the moment to take the copy.

it('the close takes a local copy and reports when it was taken', async () => {
  __setCloseBackup(backup.backupNow)
  const res = await caller.close.closeDay({ counted: 50000 })
  expect(res.backup.ok).toBe(true)
  expect(res.backup.at).toBe(res.dayClose.createdAt)
  expect(localSnapshots()).toHaveLength(1)
  expect((await caller.backup.status()).pillStatus).toBe('ok')
})

it('a backup that fails never costs the owner the close', async () => {
  // The money is already committed when the copy is attempted. A full disk or a yanked USB stick
  // must cost the owner a copy, never the day's books.
  __setCloseBackup(async () => { throw new Error('disk full') })
  const res = await caller.close.closeDay({ counted: 50000, note: 'مطابق' })
  expect(res.dayClose.counted).toBe(50000)
  expect((await caller.close.lastClose())!.counted).toBe(50000)
  expect(res.backup.ok).toBe(false)
  expect(res.backup.at).toBeNull()
  expect(res.backup.usb).toBeNull()
})

it('the close says when its copy never reached a stick', async () => {
  // A local copy alone sits on the same disk as the books. The owner has to be told it is the only one.
  __setCloseBackup(backup.backupNow)
  const res = await caller.close.closeDay({ counted: 50000 })
  expect(res.backup.ok).toBe(true)
  expect(res.backup.usb).toBe('absent')
})

it('the close says when its copy did reach a stick', async () => {
  backup.__setBackupConfig({ detectUsb: async () => join(tmp, 'stick') })
  __setCloseBackup(backup.backupNow)
  const res = await caller.close.closeDay({ counted: 50000 })
  expect(res.backup.ok).toBe(true)
  expect(res.backup.usb).toBe('copied')
  expect((await caller.backup.status()).lastUsb).not.toBeNull()
})

it('closes cleanly when no backup is wired', async () => {
  const res = await caller.close.closeDay({ counted: 50000 })
  expect(res.backup).toEqual({ ok: false, at: null, usb: null })
  expect(localSnapshots()).toHaveLength(0)
})

it('two closes in a row each keep their own copy', async () => {
  // Snapshot names were second-resolution, and the snapshot refuses to overwrite an existing file —
  // so a second close inside the same second lost its copy without anyone noticing.
  __setCloseBackup(backup.backupNow)
  const first = await caller.close.closeDay({ counted: 50000 })
  const second = await caller.close.closeDay({ counted: 50000 })
  expect(first.backup.ok).toBe(true)
  expect(second.backup.ok).toBe(true)
  expect(localSnapshots()).toHaveLength(2)
})
