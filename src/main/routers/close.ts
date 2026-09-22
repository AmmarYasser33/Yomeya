// src/main/routers/close.ts
import { z } from 'zod'
import { isNull, eq, desc, and } from 'drizzle-orm'
import { router, protectedProcedure } from '../trpc/trpc'
import { cashMovements, dayCloses, appMeta, invoices, invoiceLines } from '../db/schema'
import { signedAmount, expected as expectedFn, closeDiff, drawerBalance } from '../lib/cash-core'
import { assertWritable } from '../services/license'
import { now, businessDate } from '../lib/time'
import { createLogger } from '../lib/logger'
import type { Ctx } from '../trpc/context'
import type { FanOutResult, UsbState } from '../services/backup/destinations'

const log = createLogger('close')

export interface DayClose {
  id: number; businessDate: string; opening: number; expected: number
  counted: number; diff: number; note: string | null; createdAt: number
}

export interface SessionSummary {
  sales: number; invoiceCount: number; grossProfit: number; newCredit: number; expenses: number
}

// `usb` says whether the off-device copy happened; null when no copy was taken at all.
export interface CloseBackupResult { ok: boolean; at: number | null; usb: UsbState | null }

// A backup nobody presses is not a backup. The close is the one moment the owner is reliably at the
// machine and finished for the session, so it is where the copy gets taken. Wired once at boot and
// left unwired everywhere else, so a close outside the running app writes no files.
let CLOSE_BACKUP: ((db: Ctx['db']) => Promise<FanOutResult>) | null = null
export function __setCloseBackup(fn: ((db: Ctx['db']) => Promise<FanOutResult>) | null): void { CLOSE_BACKUP = fn }

const BRANCH = 1 // single-branch in Phase 1; close math is scoped to this branch

// The window is (fromMs, toMs] — a movement/invoice at exactly fromMs belonged to the PRIOR session.
export function sessionSummary(db: any, fromMs: number, toMs: number): SessionSummary {
  const inWin = (ms: number): boolean => ms > fromMs && ms <= toMs
  let sales = 0, invoiceCount = 0, newCredit = 0
  for (const inv of db.select({ total: invoices.total, onCredit: invoices.onCredit, createdAt: invoices.createdAt }).from(invoices).all()) {
    if (!inWin(inv.createdAt)) continue
    sales += inv.total            // return invoices carry negative totals → NET
    invoiceCount += 1
    newCredit += inv.onCredit
  }
  let cogs = 0
  for (const row of db
    .select({ qty: invoiceLines.qty, unitCost: invoiceLines.unitCost, createdAt: invoices.createdAt })
    .from(invoiceLines).innerJoin(invoices, eq(invoiceLines.invoiceId, invoices.id)).all()) {
    if (inWin(row.createdAt)) cogs += row.qty * row.unitCost
  }
  let expenses = 0
  for (const mv of db.select({ type: cashMovements.type, amount: cashMovements.amount, createdAt: cashMovements.createdAt }).from(cashMovements).all()) {
    if (inWin(mv.createdAt) && mv.type === 'expense') expenses += mv.amount
  }
  return { sales, invoiceCount, grossProfit: sales - cogs, newCredit, expenses }
}

function lastCloseRow(db: any): any {
  return db.select().from(dayCloses).where(eq(dayCloses.branchId, BRANCH))
    .orderBy(desc(dayCloses.createdAt), desc(dayCloses.id)).get()
}

// FIX A: classify by cash-direction-signed value, not raw amount magnitude.
// amounts are stored as POSITIVE magnitudes; direction comes from type.
function openBreakdown(db: any): { in: number; out: number } {
  const rows = db.select().from(cashMovements)
    .where(and(eq(cashMovements.branchId, BRANCH), isNull(cashMovements.dayCloseId))).all()
  let ins = 0, outs = 0
  for (const m of rows) {
    const s = signedAmount(m.type, m.amount) // + for inflow, − for outflow
    if (s >= 0) ins += s; else outs += -s
  }
  return { in: ins, out: outs }
}

export const closeRouter = router({
  lastClose: protectedProcedure.query(({ ctx }): DayClose | null => {
    const r = lastCloseRow(ctx.db)
    return r ? { id: r.id, businessDate: r.businessDate, opening: r.opening, expected: r.expected, counted: r.counted, diff: r.diff, note: r.note, createdAt: r.createdAt } : null
  }),

  getExpected: protectedProcedure.query(({ ctx }) => {
    const last = lastCloseRow(ctx.db)
    const opening = last ? last.counted : 0
    const b = openBreakdown(ctx.db)
    return { opening, expected: expectedFn(opening, b.in, b.out), breakdown: b }
  }),

  closeDay: protectedProcedure.input(z.object({ counted: z.number().int().nonnegative(), note: z.string().optional() }))
    .mutation(async ({ ctx, input }): Promise<{ dayClose: DayClose; summary: SessionSummary; backup: CloseBackupResult }> => {
      assertWritable(ctx.db)
      const ts = now()
      const { id, summary } = ctx.db.transaction((tx: any) => {
        const bd = businessDate(ts)
        const last = lastCloseRow(tx)
        const summary = sessionSummary(tx, last?.createdAt ?? 0, ts)
        const opening = last ? last.counted : 0
        const b = openBreakdown(tx)
        const exp = expectedFn(opening, b.in, b.out)
        const diff = closeDiff(input.counted, exp)

        // non-zero difference: signed settlement (negative = shortage, positive = surplus)
        if (diff !== 0) {
          tx.insert(cashMovements).values({
            branchId: BRANCH, type: 'close_adjustment', amount: diff,
            note: input.note ?? null, dayCloseId: null, createdAt: ts,
          }).run()
        }
        const close = tx.insert(dayCloses).values({
          branchId: BRANCH, businessDate: bd, opening, expected: exp, counted: input.counted, diff,
          note: input.note ?? null, createdAt: ts,
        }).returning({ id: dayCloses.id }).get()
        tx.update(cashMovements).set({ dayCloseId: close.id })
          .where(and(eq(cashMovements.branchId, BRANCH), isNull(cashMovements.dayCloseId))).run()

        // FIX B: invariant uses signedAmount recomputation to match drawerBalance's convention.
        const rows = tx.select().from(cashMovements).where(eq(cashMovements.branchId, BRANCH)).all()
        const drawer = drawerBalance(tx, BRANCH).piastres
        const jsSigned = rows.reduce((a: number, r: any) => a + signedAmount(r.type, r.amount), 0)
        const invariantOk = drawer === jsSigned
        tx.insert(appMeta).values({ key: 'last_close_invariant_ok', value: invariantOk ? '1' : '0' })
          .onConflictDoUpdate({ target: appMeta.key, set: { value: invariantOk ? '1' : '0' } }).run()
        return { id: close.id, summary }
      })
      const r = ctx.db.select().from(dayCloses).where(eq(dayCloses.id, id)).get()!

      // The money is already committed. A copy that fails is worth a log line and a quiet pill —
      // never the owner's close.
      let backup: CloseBackupResult = { ok: false, at: null, usb: null }
      if (CLOSE_BACKUP) {
        try {
          const copy = await CLOSE_BACKUP(ctx.db)
          backup = { ok: true, at: ts, usb: copy.usb.state }
        } catch (e) {
          log.error('post-close backup failed', e)
        }
      }

      return {
        dayClose: { id: r.id, businessDate: r.businessDate, opening: r.opening, expected: r.expected, counted: r.counted, diff: r.diff, note: r.note, createdAt: r.createdAt },
        summary,
        backup,
      }
    }),
})
