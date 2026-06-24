export type ReportName = 'daySummary' | 'monthlyPnl' | 'topItems' | 'lowStock' | 'debtAging' | 'cashStatement'

// A period is either a single business date (YYYY-MM-DD) or a month (YYYY-MM) or a closed range.
export type ReportPeriod =
  | { kind: 'day'; date: string }
  | { kind: 'month'; month: string }
  | { kind: 'range'; fromMs: number; toMs: number }

export interface DaySummary {
  date: string            // business date YYYY-MM-DD
  sales: number           // قرش — Σ sale-invoice totals for the day
  invoiceCount: number
  grossProfit: number     // قرش — sales − COGS for the day
  newCredit: number       // قرش — Σ on_credit of the day's sale invoices
  expenses: number        // قرش — Σ expense movements for the day
  cashIn: number          // قرش — Σ positive-direction cash movements for the day
  cashOut: number         // قرش — Σ outflow movements for the day
  drawerBalance: number   // قرش — Σ signed movements up to and including the day
}

export interface Pnl {
  month: string           // YYYY-MM
  sales: number           // قرش — Σ sale-invoice totals
  cogs: number            // قرش — Σ (qty × unit_cost) over sale lines
  grossProfit: number     // قرش — sales − cogs
  expenses: number        // قرش — Σ expense movements
  shrinkage: number       // قرش — −Σ value_delta of stock adjustments (a loss is positive here)
  netProfit: number       // قرش — gross − expenses − shrinkage
  ownerDraw: number       // قرش — Σ owner_draw movements (separate line BELOW net)
  provisionalCount: number    // # of month's invoice lines with provisional_cost = 1 (cost snapshot taken at stock ≤ 0)
  provisionalSubtotal: number // قرش — Σ line total of those provisional-cost lines (margin on these is unreliable)
}

export interface TopItemRow {
  itemId: number
  name: string
  qtySold: number         // base units
  salesTotal: number      // قرش — Σ line totals
}

export interface MarginRow {
  itemId: number
  name: string
  margin: number          // قرش — Σ (line total − qty × unit_cost), quick-sale lines excluded
  qtySold: number
}

export interface TopItemsResult {
  bySales: TopItemRow[]
  byMargin: MarginRow[]
  provisionalCount: number    // # of period's invoice lines with provisional_cost = 1 (their margin is unreliable)
}

export interface LowStockRow {
  level: 'item' | 'variant'
  itemId: number
  variantId: number | null
  name: string            // includes size/color for a variant
  qty: number
  reorderLevel: number
}

export interface AgingRow {
  customerId: number
  name: string
  balance: number         // قرش — current ledger balance (Σ statement lines)
  oldestUnpaidMs: number | null  // unix-ms of the oldest still-unpaid credit invoice (FIFO)
  ageDays: number         // whole days since oldestUnpaidMs (0 if none)
}

// The cash ledger view (cash.listMovements, with runningBalance) owns the `Movement` name.
// The cash-statement report row is the DISTINCT CashStatementRow — never reuse the bare name.
export interface CashStatementRow {
  id: number
  type: string
  amount: number          // قرش — stored magnitude (always > 0 except reversals)
  signed: number          // قرش — direction-applied (in = +, out = −)
  note: string | null
  expenseCategory: string | null
  reversesMovementId: number | null
  createdAt: number       // unix-ms
}

export interface CashStatementFilter {
  fromMs?: number
  toMs?: number
  type?: string           // a single cash_movements.type to filter to
}
