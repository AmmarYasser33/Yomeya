// src/main/lib/cash-core.ts
import { sql, eq, and } from 'drizzle-orm'
import { cashMovements, dayCloses, counters, customers } from '../db/schema'
import { appError } from '../trpc/errors'
import { businessDate } from './time'

export const OUTFLOW_TYPES = ['purchase_cash', 'supplier_payment', 'expense', 'owner_draw', 'return_refund'] as const

export function signedAmount(type: string, amount: number): number {
  return (OUTFLOW_TYPES as readonly string[]).includes(type) ? -amount : amount
}

export interface RecordMovementInput {
  branchId: number
  type: 'sale_cash' | 'customer_payment' | 'opening_deposit' | 'purchase_cash'
      | 'supplier_payment' | 'expense' | 'owner_draw' | 'return_refund' | 'close_adjustment'
  amount: number
  refKind?: string; refId?: number
  reversesMovementId?: number
  expenseCategory?: 'rent' | 'electricity' | 'wages' | 'transport' | 'other'
  note?: string
  createdAt: number
}

export function assertDayOpen(tx: any, branchId: number, bd: string): void {
  const closed = tx.select().from(dayCloses)
    .where(and(eq(dayCloses.branchId, branchId), eq(dayCloses.businessDate, bd))).get()
  if (closed) throw appError('CONFLICT', 'close.dayLocked')
}

// Gapless per-(branch,kind) counter via the drizzle query builder (NOT a raw RETURNING string).
export function bumpCounter(tx: any, branchId: number, kind: 'sale' | 'return' | 'purchase'): number {
  const row = tx.update(counters)
    .set({ value: sql`${counters.value} + 1` })
    .where(and(eq(counters.branchId, branchId), eq(counters.kind, kind)))
    .returning({ value: counters.value }).get() as { value: number } | undefined
  if (!row) throw appError('INTERNAL', 'cash.counterMissing')
  return row.value
}

export function addToCustomerBalance(tx: any, customerId: number, delta: number): void {
  tx.update(customers).set({ balance: sql`${customers.balance} + ${delta}` })
    .where(eq(customers.id, customerId)).run()
}

export function recordMovement(tx: any, input: RecordMovementInput): { id: number } {
  const isReversal = input.reversesMovementId != null
  if (isReversal) {
    if (input.note == null || input.note.trim() === '') throw appError('VALIDATION', 'cash.reversalNote')
    if (input.amount >= 0) throw appError('VALIDATION', 'cash.reversalSign')
  } else if (input.amount <= 0) {
    throw appError('VALIDATION', 'cash.positiveAmount')
  }
  assertDayOpen(tx, input.branchId, businessDate(input.createdAt))
  const row = tx.insert(cashMovements).values({
    branchId: input.branchId, type: input.type, amount: input.amount,
    refKind: input.refKind ?? null, refId: input.refId ?? null,
    reversesMovementId: input.reversesMovementId ?? null,
    expenseCategory: input.expenseCategory ?? null, note: input.note ?? null,
    dayCloseId: null, createdAt: input.createdAt,
  }).returning({ id: cashMovements.id }).get()
  return { id: row.id }
}

export function drawerBalance(db: any, branchId: number): { piastres: number } {
  const inList = sql.join(OUTFLOW_TYPES.map((t) => sql`${t}`), sql`, `)
  const row = db.get(
    sql`SELECT COALESCE(SUM(
      CASE
        WHEN type IN (${inList}) THEN -amount
        ELSE amount
      END
    ), 0) AS s FROM cash_movements WHERE branch_id = ${branchId}`,
  ) as { s: number }
  return { piastres: row.s }
}

export function signedSum(rows: { amount: number }[]): number {
  return rows.reduce((a, r) => a + r.amount, 0)
}
export function expected(openingCounted: number, ins: number, outs: number): number {
  return openingCounted + ins - outs
}
export function closeDiff(counted: number, expectedV: number): number {
  return counted - expectedV
}
