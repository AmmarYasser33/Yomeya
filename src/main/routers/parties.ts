import { z } from 'zod'
import { and, eq, gt, ne, inArray, sql } from 'drizzle-orm'
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import { router, protectedProcedure } from '../trpc/trpc'
import { appError } from '../trpc/errors'
import { customers, invoices, cashMovements, suppliers, purchases } from '../db/schema'
import { now } from '../lib/time'
import { recordMovement, addToCustomerBalance } from '../lib/cash-core'
import { reconstructAging, customerAgeDaysFrom } from '../lib/books-math'

export type LedgerRow = {
  id: number
  name: string
  balance: number
  phone: string | null
  ageDays: number
  lastNote: string | null
}
export type PartyDetail = {
  id: number
  name: string
  phone: string | null
  creditLimit: number | null
  balance: number
  notes: string | null
}
export type StatementLine = {
  ts: number
  kind: 'credit_sale' | 'credit_purchase' | 'payment' | 'credit_return'
  label: string
  amount: number
  runningBalance: number
}
export type PartyInput = { name: string; phone?: string; creditLimit?: number; notes?: string }

const partyInput = z.object({
  name: z.string().min(1),
  phone: z.string().optional(),
  creditLimit: z.number().int().nonnegative().optional(),
  notes: z.string().optional(),
})

// One grouped pass (no N+1): pull every credit invoice and every customer_payment for the listed
// customers, bucket them by customer, reconstruct oldest-first aging, and age from the oldest
// still-open invoice. nowMs is read once and shared across all rows.
function ageDaysByCustomer(db: BetterSQLite3Database<any>, customerIds: number[]): Map<number, number> {
  const ages = new Map<number, number>()
  if (customerIds.length === 0) return ages
  const nowMs = now()
  const credits = db
    .select({ customerId: invoices.customerId, id: invoices.id, createdAt: invoices.createdAt, onCredit: invoices.onCredit })
    .from(invoices)
    .where(and(inArray(invoices.customerId, customerIds), ne(invoices.onCredit, 0)))
    .all()
  const payments = db
    .select({ customerId: cashMovements.refId, amount: cashMovements.amount })
    .from(cashMovements)
    .where(and(eq(cashMovements.type, 'customer_payment'), eq(cashMovements.refKind, 'customer'), inArray(cashMovements.refId, customerIds)))
    .all()
  const creditsBy = new Map<number, { id: number; createdAt: number; onCredit: number }[]>()
  for (const c of credits) {
    if (c.customerId == null) continue
    ;(creditsBy.get(c.customerId) ?? creditsBy.set(c.customerId, []).get(c.customerId)!).push(c)
  }
  const paysBy = new Map<number, { amount: number }[]>()
  for (const p of payments) {
    if (p.customerId == null) continue
    ;(paysBy.get(p.customerId) ?? paysBy.set(p.customerId, []).get(p.customerId)!).push({ amount: p.amount })
  }
  for (const id of customerIds) {
    const open = reconstructAging(creditsBy.get(id) ?? [], paysBy.get(id) ?? [])
    ages.set(id, customerAgeDaysFrom(open, nowMs))
  }
  return ages
}

export const partiesRouter = router({
  listCustomers: protectedProcedure.query(({ ctx }): LedgerRow[] => {
    const rows = ctx.db
      .select()
      .from(customers)
      .where(gt(customers.balance, 0))
      .all()
    const ages = ageDaysByCustomer(ctx.db, rows.map((c) => c.id)) // single grouped pass, no N+1
    return rows
      .map((c) => ({
        id: c.id,
        name: c.name,
        balance: c.balance,
        phone: c.phone ?? null,
        ageDays: ages.get(c.id) ?? 0,
        lastNote: null as string | null,
      }))
      .sort((a, b) => b.balance - a.balance)
  }),

  getCustomer: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .query(({ ctx, input }): PartyDetail => {
      const c = ctx.db.select().from(customers).where(eq(customers.id, input.id)).get()
      if (!c) throw appError('NOT_FOUND', 'parties.errors.customerNotFound')
      return {
        id: c.id, name: c.name, phone: c.phone ?? null,
        creditLimit: c.creditLimit ?? null, balance: c.balance, notes: c.notes ?? null,
      }
    }),

  createCustomer: protectedProcedure
    .input(partyInput)
    .mutation(({ ctx, input }): { id: number } => {
      const res = ctx.db
        .insert(customers)
        .values({
          name: input.name, phone: input.phone ?? null,
          creditLimit: input.creditLimit ?? null, balance: 0, notes: input.notes ?? null,
        })
        .run()
      return { id: Number(res.lastInsertRowid) }
    }),

  customerStatement: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .query(({ ctx, input }): StatementLine[] => {
      const c = ctx.db.select().from(customers).where(eq(customers.id, input.id)).get()
      if (!c) throw appError('NOT_FOUND', 'parties.errors.customerNotFound')
      // onCredit > 0 = credit sale (raises debt); onCredit < 0 = credit return (shrinks debt).
      // Both carry a non-zero on_credit on the customer's invoices — select with `ne`, branch on sign.
      const credits = ctx.db
        .select({ ts: invoices.createdAt, amount: invoices.onCredit })
        .from(invoices)
        .where(and(eq(invoices.customerId, input.id), ne(invoices.onCredit, 0)))
        .all()
      const payments = ctx.db
        .select({ ts: cashMovements.createdAt, amount: cashMovements.amount })
        .from(cashMovements)
        .where(and(eq(cashMovements.type, 'customer_payment'), eq(cashMovements.refId, input.id), eq(cashMovements.refKind, 'customer')))
        .all()
      const merged: Omit<StatementLine, 'runningBalance'>[] = [
        ...credits.map((r) => r.amount > 0
          ? { ts: r.ts, kind: 'credit_sale' as const, label: 'parties.statement.creditSale', amount: r.amount }   // raises debt
          : { ts: r.ts, kind: 'credit_return' as const, label: 'parties.statement.creditReturn', amount: r.amount }), // negative: shrinks debt
        ...payments.map((r) => ({
          ts: r.ts,
          kind: 'payment' as const,
          label: 'parties.statement.payment',
          amount: -r.amount, // negative: reduces what they owe
        })),
      ].sort((a, b) => a.ts - b.ts)
      let running = 0
      return merged.map((m) => {
        running += m.amount
        return { ...m, runningBalance: running }
      })
    }),

  collect: protectedProcedure
    .input(z.object({
      customerId: z.number().int().positive(),
      amount: z.number().int().positive(),
      note: z.string().optional(),
    }))
    .mutation(({ ctx, input }): { movementId: number } => {
      const ts = now()
      return ctx.db.transaction((tx) => {
        // No explicit day guard: recordMovement calls assertDayOpen internally.
        const c = tx.select().from(customers).where(eq(customers.id, input.customerId)).get()
        if (!c) throw appError('NOT_FOUND', 'parties.errors.customerNotFound')
        const { id } = recordMovement(tx as any, {
          branchId: 1, type: 'customer_payment', amount: input.amount,
          refKind: 'customer', refId: input.customerId, note: input.note, createdAt: ts,
        })
        addToCustomerBalance(tx as any, input.customerId, -input.amount)
        return { movementId: id }
      })
    }),

  listSuppliers: protectedProcedure.query(({ ctx }): LedgerRow[] => {
    const rows = ctx.db.select().from(suppliers).where(gt(suppliers.balance, 0)).all()
    return rows
      .map((s) => ({
        id: s.id, name: s.name, balance: s.balance,
        phone: s.phone ?? null, ageDays: 0, lastNote: null as string | null,
      }))
      .sort((a, b) => b.balance - a.balance)
  }),

  getSupplier: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .query(({ ctx, input }): PartyDetail => {
      const s = ctx.db.select().from(suppliers).where(eq(suppliers.id, input.id)).get()
      if (!s) throw appError('NOT_FOUND', 'parties.errors.supplierNotFound')
      return { id: s.id, name: s.name, phone: s.phone ?? null, creditLimit: null, balance: s.balance, notes: s.notes ?? null }
    }),

  createSupplier: protectedProcedure
    .input(partyInput)
    .mutation(({ ctx, input }): { id: number } => {
      const res = ctx.db.insert(suppliers).values({
        name: input.name, phone: input.phone ?? null, balance: 0, notes: input.notes ?? null,
      }).run()
      return { id: Number(res.lastInsertRowid) }
    }),

  supplierStatement: protectedProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .query(({ ctx, input }): StatementLine[] => {
      const s = ctx.db.select().from(suppliers).where(eq(suppliers.id, input.id)).get()
      if (!s) throw appError('NOT_FOUND', 'parties.errors.supplierNotFound')
      const credits = ctx.db
        .select({ ts: purchases.createdAt, amount: purchases.onCredit })
        .from(purchases)
        .where(and(eq(purchases.supplierId, input.id), gt(purchases.onCredit, 0)))
        .all()
      const payments = ctx.db
        .select({ ts: cashMovements.createdAt, amount: cashMovements.amount })
        .from(cashMovements)
        .where(and(eq(cashMovements.type, 'supplier_payment'), eq(cashMovements.refId, input.id), eq(cashMovements.refKind, 'supplier')))
        .all()
      const merged: Omit<StatementLine, 'runningBalance'>[] = [
        ...credits.map((r) => ({ ts: r.ts, kind: 'credit_purchase' as const, label: 'parties.statement.creditPurchase', amount: r.amount })),
        ...payments.map((r) => ({ ts: r.ts, kind: 'payment' as const, label: 'parties.statement.payment', amount: -r.amount })),
      ].sort((a, b) => a.ts - b.ts)
      let running = 0
      return merged.map((m) => { running += m.amount; return { ...m, runningBalance: running } })
    }),

  pay: protectedProcedure
    .input(z.object({
      supplierId: z.number().int().positive(),
      amount: z.number().int().positive(),
      note: z.string().optional(),
    }))
    .mutation(({ ctx, input }): { movementId: number } => {
      const ts = now()
      return ctx.db.transaction((tx) => {
        // No explicit day guard: recordMovement calls assertDayOpen internally.
        const s = tx.select().from(suppliers).where(eq(suppliers.id, input.supplierId)).get()
        if (!s) throw appError('NOT_FOUND', 'parties.errors.supplierNotFound')
        const { id } = recordMovement(tx as any, {
          branchId: 1, type: 'supplier_payment', amount: input.amount,
          refKind: 'supplier', refId: input.supplierId, note: input.note, createdAt: ts,
        })
        addToSupplierBalance(tx as any, input.supplierId, -input.amount)
        return { movementId: id }
      })
    }),
})

export function addToSupplierBalance(db: BetterSQLite3Database<any>, supplierId: number, delta: number): void {
  db.update(suppliers).set({ balance: sql`${suppliers.balance} + ${delta}` }).where(eq(suppliers.id, supplierId)).run()
}
