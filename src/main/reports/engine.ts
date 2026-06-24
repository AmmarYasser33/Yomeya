import { eq } from 'drizzle-orm'
import type { openDb } from '../db/client'
import { businessDate } from '../lib/time'
import { invoices, invoiceLines, cashMovements, stockAdjustments } from '../db/schema'
import type { Pnl, DaySummary } from './types'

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

const OUTFLOW = new Set(['purchase_cash', 'supplier_payment', 'expense', 'owner_draw', 'return_refund'])

// A reversal already stores a negative amount; otherwise outflows are negative, inflows positive.
function signedAmount(type: string, amount: number, reversesMovementId: number | null): number {
  if (reversesMovementId !== null) return amount       // reversal is pre-signed
  return OUTFLOW.has(type) ? -amount : amount
}

export function daySummary(db: Db, date: string): DaySummary {
  let sales = 0, invoiceCount = 0, newCredit = 0
  for (const inv of db.select({ total: invoices.total, onCredit: invoices.onCredit, createdAt: invoices.createdAt }).from(invoices).all()) {
    if (businessDate(inv.createdAt) !== date) continue
    sales += inv.total
    invoiceCount += 1
    newCredit += inv.onCredit
  }

  let cogs = 0
  for (const row of db
    .select({ qty: invoiceLines.qty, unitCost: invoiceLines.unitCost, createdAt: invoices.createdAt })
    .from(invoiceLines)
    .innerJoin(invoices, eq(invoiceLines.invoiceId, invoices.id))
    .all())
    if (businessDate(row.createdAt) === date) cogs += row.qty * row.unitCost

  let expenses = 0, cashIn = 0, cashOut = 0, drawerBalance = 0
  for (const mv of db
    .select({ type: cashMovements.type, amount: cashMovements.amount, reverses: cashMovements.reversesMovementId, createdAt: cashMovements.createdAt })
    .from(cashMovements).all()) {
    const bd = businessDate(mv.createdAt)
    const signed = signedAmount(mv.type, mv.amount, mv.reverses)
    if (bd <= date) drawerBalance += signed
    if (bd !== date) continue
    if (mv.type === 'expense') expenses += mv.amount
    if (signed >= 0) cashIn += signed
    else cashOut += -signed
  }

  return { date, sales, invoiceCount, grossProfit: sales - cogs, newCredit, expenses, cashIn, cashOut, drawerBalance }
}
