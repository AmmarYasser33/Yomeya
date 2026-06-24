import { eq } from 'drizzle-orm'
import type { openDb } from '../db/client'
import { businessDate } from '../lib/time'
import { invoices, invoiceLines, cashMovements, stockAdjustments } from '../db/schema'
import type { Pnl } from './types'

type Db = ReturnType<typeof openDb>

// In a month iff businessDate(createdAt) starts with `month` (YYYY-MM).
const inMonth = (ms: number, month: string): boolean => businessDate(ms).startsWith(month)

export function monthlyPnl(db: Db, month: string): Pnl {
  // Sales = Σ totals of sale+return invoices in the month (returns are negative → net).
  let sales = 0
  for (const inv of db.select({ total: invoices.total, createdAt: invoices.createdAt }).from(invoices).all())
    if (inMonth(inv.createdAt, month)) sales += inv.total

  // COGS = Σ (qty × unit_cost) over the month's invoice lines (return lines have negative qty → net).
  // Also count/sum the provisional-cost lines (provisional_cost = 1) so the report can flag that some
  // margin rests on a snapshot taken at stock ≤ 0 — surfaced, never silently folded away.
  let cogs = 0
  let provisionalCount = 0
  let provisionalSubtotal = 0
  for (const row of db
    .select({ qty: invoiceLines.qty, unitCost: invoiceLines.unitCost, total: invoiceLines.total, provisionalCost: invoiceLines.provisionalCost, createdAt: invoices.createdAt })
    .from(invoiceLines)
    .innerJoin(invoices, eq(invoiceLines.invoiceId, invoices.id))
    .all()) {
    if (!inMonth(row.createdAt, month)) continue
    cogs += row.qty * row.unitCost
    if (row.provisionalCost === 1) { provisionalCount += 1; provisionalSubtotal += row.total }
  }

  // Expenses = Σ expense-movement amounts in the month.
  let expenses = 0
  let ownerDraw = 0
  for (const mv of db.select({ type: cashMovements.type, amount: cashMovements.amount, createdAt: cashMovements.createdAt }).from(cashMovements).all()) {
    if (!inMonth(mv.createdAt, month)) continue
    if (mv.type === 'expense') expenses += mv.amount
    else if (mv.type === 'owner_draw') ownerDraw += mv.amount
  }

  // Shrinkage = −Σ value_delta in the month (a damage row has value_delta < 0 → positive loss).
  let shrinkage = 0
  for (const adj of db.select({ valueDelta: stockAdjustments.valueDelta, createdAt: stockAdjustments.createdAt }).from(stockAdjustments).all())
    if (inMonth(adj.createdAt, month)) shrinkage += -adj.valueDelta

  const grossProfit = sales - cogs
  const netProfit = grossProfit - expenses - shrinkage
  return { month, sales, cogs, grossProfit, expenses, shrinkage, netProfit, ownerDraw, provisionalCount, provisionalSubtotal }
}
