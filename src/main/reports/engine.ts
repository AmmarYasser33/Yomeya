import { eq } from 'drizzle-orm'
import type { openDb } from '../db/client'
import { businessDate } from '../lib/time'
import { reconstructAging } from '../lib/books-math'
import { invoices, invoiceLines, cashMovements, stockAdjustments, items, variants, customers } from '../db/schema'
import type { Pnl, DaySummary, TopItemsResult, TopItemRow, MarginRow, ReportPeriod, LowStockRow, AgingRow, CashStatementRow, CashStatementFilter } from './types'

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

function periodWindow(period: ReportPeriod): { fromMs: number; toMs: number } {
  if (period.kind === 'range') return { fromMs: period.fromMs, toMs: period.toMs }
  // day/month windows are matched by businessDate(), so use a wide ms window and let the date filter narrow it.
  return { fromMs: 0, toMs: Number.MAX_SAFE_INTEGER }
}

function inPeriod(ms: number, period: ReportPeriod): boolean {
  if (period.kind === 'day') return businessDate(ms) === period.date
  if (period.kind === 'month') return businessDate(ms).startsWith(period.month)
  return ms >= period.fromMs && ms <= period.toMs
}

export function topItems(db: Db, period: ReportPeriod): TopItemsResult {
  const win = periodWindow(period)
  const lines = db
    .select({
      itemId: invoiceLines.itemId,
      variantId: invoiceLines.variantId,
      description: invoiceLines.description,
      qty: invoiceLines.qty,
      unitCost: invoiceLines.unitCost,
      total: invoiceLines.total,
      provisionalCost: invoiceLines.provisionalCost,
      createdAt: invoices.createdAt,
      kind: invoices.kind,
    })
    .from(invoiceLines)
    .innerJoin(invoices, eq(invoiceLines.invoiceId, invoices.id))
    .all()

  const variantOwner = new Map<number, number>()
  for (const v of db.select({ id: variants.id, itemId: variants.itemId }).from(variants).all()) variantOwner.set(v.id, v.itemId)
  const itemName = new Map<number, string>()
  for (const it of db.select({ id: items.id, name: items.name }).from(items).all()) itemName.set(it.id, it.name)

  const sales = new Map<number, TopItemRow>()
  const margins = new Map<number, MarginRow>()
  let provisionalCount = 0 // # of in-period lines whose cost snapshot was taken at stock ≤ 0
  for (const ln of lines) {
    if (ln.createdAt < win.fromMs || ln.createdAt > win.toMs) continue
    if (!inPeriod(ln.createdAt, period)) continue
    if (ln.provisionalCost === 1) provisionalCount += 1
    const ownerItemId = ln.itemId ?? (ln.variantId !== null ? variantOwner.get(ln.variantId) ?? null : null)
    // best-sellers: include quick-sale lines under a synthetic bucket keyed by description.
    if (ownerItemId !== null) {
      const name = itemName.get(ownerItemId) ?? ''
      const s = sales.get(ownerItemId) ?? { itemId: ownerItemId, name, qtySold: 0, salesTotal: 0 }
      s.qtySold += ln.qty; s.salesTotal += ln.total; sales.set(ownerItemId, s)
      // margin column: real items/variants only (quick-sale already excluded by the null guard).
      const m = margins.get(ownerItemId) ?? { itemId: ownerItemId, name, margin: 0, qtySold: 0 }
      m.margin += ln.total - ln.qty * ln.unitCost; m.qtySold += ln.qty; margins.set(ownerItemId, m)
    } else if (ln.description) {
      const key = -1 // synthetic bucket for quick-sale (sales only)
      const s = sales.get(key) ?? { itemId: key, name: ln.description, qtySold: 0, salesTotal: 0 }
      s.qtySold += ln.qty; s.salesTotal += ln.total; sales.set(key, s)
    }
  }

  return {
    bySales: [...sales.values()].sort((a, b) => b.salesTotal - a.salesTotal),
    byMargin: [...margins.values()].sort((a, b) => b.margin - a.margin),
    provisionalCount,
  }
}

export function lowStock(db: Db): LowStockRow[] {
  const out: LowStockRow[] = []
  for (const it of db
    .select({ id: items.id, name: items.name, qty: items.qty, reorder: items.reorderLevel, type: items.type })
    .from(items)
    .where(eq(items.isActive, 1))
    .all()) {
    if (it.type === 'simple' && it.qty <= it.reorder)
      out.push({ level: 'item', itemId: it.id, variantId: null, name: it.name, qty: it.qty, reorderLevel: it.reorder })
  }
  const itemName = new Map<number, string>()
  for (const it of db.select({ id: items.id, name: items.name }).from(items).all()) itemName.set(it.id, it.name)
  for (const v of db
    .select({ id: variants.id, itemId: variants.itemId, size: variants.size, color: variants.color, qty: variants.qty, reorder: variants.reorderLevel })
    .from(variants)
    .all()) {
    const reorder = v.reorder ?? 0
    if (v.qty <= reorder) {
      const label = [itemName.get(v.itemId) ?? '', v.size, v.color].filter(Boolean).join(' ')
      out.push({ level: 'variant', itemId: v.itemId, variantId: v.id, name: label, qty: v.qty, reorderLevel: reorder })
    }
  }
  return out
}

const DAY_MS = 86_400_000

export function debtAging(db: Db, asOfMs: number): AgingRow[] {
  const out: AgingRow[] = []
  for (const c of db.select({ id: customers.id, name: customers.name, balance: customers.balance }).from(customers).all()) {
    if (c.balance <= 0) continue

    // Every credit-side invoice for this customer; return invoices carry negative on_credit and are
    // netted by reconstructAging exactly as the customer-balance invariant nets them.
    const creditInvoices = db
      .select({ id: invoices.id, createdAt: invoices.createdAt, onCredit: invoices.onCredit })
      .from(invoices)
      .where(eq(invoices.customerId, c.id))
      .all()
      .filter((r) => r.onCredit !== 0)

    // The payment lump: customer_payment movements for this customer.
    const payments: { amount: number }[] = []
    for (const mv of db
      .select({ amount: cashMovements.amount, refId: cashMovements.refId, refKind: cashMovements.refKind, type: cashMovements.type })
      .from(cashMovements)
      .all())
      if (mv.type === 'customer_payment' && mv.refKind === 'customer' && mv.refId === c.id) payments.push({ amount: mv.amount })

    const open = reconstructAging(creditInvoices, payments) // oldest-first, outstanding > 0
    const oldest = open[0] ?? null
    const oldestUnpaidMs = oldest ? oldest.createdAt : null
    const ageDays = oldestUnpaidMs !== null ? Math.max(0, Math.floor((asOfMs - oldestUnpaidMs) / DAY_MS)) : 0
    out.push({ customerId: c.id, name: c.name, balance: c.balance, oldestUnpaidMs, ageDays })
  }
  return out.sort((a, b) => (b.ageDays - a.ageDays))
}

export function cashStatement(db: Db, filter: CashStatementFilter): CashStatementRow[] {
  return db
    .select({
      id: cashMovements.id, type: cashMovements.type, amount: cashMovements.amount,
      note: cashMovements.note, expenseCategory: cashMovements.expenseCategory,
      reverses: cashMovements.reversesMovementId, createdAt: cashMovements.createdAt,
    })
    .from(cashMovements)
    .all()
    .filter((r) => (filter.fromMs === undefined || r.createdAt >= filter.fromMs)
      && (filter.toMs === undefined || r.createdAt <= filter.toMs)
      && (filter.type === undefined || r.type === filter.type))
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((r) => ({
      id: r.id, type: r.type, amount: r.amount,
      signed: signedAmount(r.type, r.amount, r.reverses),
      note: r.note, expenseCategory: r.expenseCategory,
      reversesMovementId: r.reverses, createdAt: r.createdAt,
    }))
}
