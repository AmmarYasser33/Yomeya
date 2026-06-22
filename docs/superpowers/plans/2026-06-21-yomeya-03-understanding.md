# Understanding (Phase 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Answer "is the shop making money or losing it?" in under three clicks by deriving six read-only reports — plus a CSV export — entirely from the existing tables with on-demand SQL, and cross-checking those reports against the shared invariant suite (owned by Plan 2).

**Architecture:** A single new Main-process router (`routers/reports.ts`) exposes seven read-only tRPC procedures; every figure is computed on demand by SQL against the 16 frozen tables (there is NO stored revenue/COGS/ledger table). The renderer adds a `screens/reports/` folder that composes the already-ported design primitives against those procedures, importing all wire types from the tRPC `AppRouter` (never from `src/main/**`). A separate accounting-core test module proves the report equations to 100%. The three balance equations are NOT authored here: Plan 2 owns `src/main/lib/invariants.ts` (`checkInvariants(db, branchId)`) and its build-failing suite; this plan only IMPORTS `checkInvariants` for report cross-checks, and the light day-close drawer check belongs to Plan 1.

**Tech Stack:** Electron 40.x, TypeScript, better-sqlite3 + Drizzle ORM, electron-trpc + zod + superjson, React + Tailwind (RTL) + the ported design primitives, TanStack Query + Zustand, Vitest + Testing Library + jsdom.

## Global Constraints

- Money = INTEGER قرش everywhere — DB, IPC, and every money component prop; convert only via `formatMoney`. No float in any financial path (parsing/accumulation/storage); the only sanctioned float is the single `/100` inside `formatMoney`.
- Time = INTEGER unix-ms UTC; only `lib/time.ts` formats/derives `business_date`; the 6am business-day boundary is computed in the fixed IANA zone `Africa/Cairo`.
- All UI text via typed `i18n` keys; ZERO Arabic string literals in components; code identifiers are English.
- Doc-silence: shipped code AND commit messages reference no design/tech/product doc and no decision code (`ق`/`ت`/`§`/`ث`). Comments are lean — only the non-obvious earns one (e.g. the 6am boundary, the FIFO oldest-debt allocation, the quick-sale `cost=0` margin exclusion).
- Append-only financials: no UPDATE/DELETE on `invoices` or `cash_movements`. Reports are READ-ONLY — this phase issues no mutations at all.
- Reports are DERIVED: there is no stored revenue/COGS/ledger table — every figure is computed by on-demand SQL at request time. The period reports (P&L, day, top-items) load the relevant rows and bucket them **by business-day in-process** (the 6am-Cairo boundary is not a plain UTC range), which is intentional for single-shop volumes; `created_at`/`search_name` indexes back the SQL-filtered queries (search, low-stock), and precomputing Cairo business-day UTC ranges to push the period filters into indexed `created_at` predicates is the documented scale-up path if a shop's history ever outgrows an in-process scan.
- Semantic design tokens only (green=in, red=out/overdue/destructive, amber=non-blocking warn); icons always paired with an Arabic label; no gradients/blur/bounce.
- Collision discipline: this vertical owns `routers/reports.ts`, `screens/reports/`, its store slice, its `reports.*` i18n keys, and its tests in its own worktree. The shared files (`trpc/router.ts` barrel, `NAV_ITEMS`, `i18n/ar.ts`, the Zustand root) are APPEND-ONLY — append entries, never rewrite. Any schema change is a NEW numbered drizzle migration, never an edit to the base migration (this phase needs none).
- Perf budgets (verify, do not regress): search ≤50ms @5k units; reports render fast on local SQLite — never a full-screen blocker, use inline skeletons.

## File Structure

| Path | Responsibility |
| --- | --- |
| `src/main/reports/types.ts` | Shared report row/output types (`DaySummary`, `Pnl`, `AgingRow`, `TopItemsResult`, `TopItemRow`, `MarginRow`, `LowStockRow`, `CashStatementRow`, `CashStatementFilter`, `ReportPeriod`, `ReportName`) consumed by the router, the engine, and the tests. Renderer code does NOT import this module — it reads the same shapes via `inferRouterOutputs<AppRouter>`. (`InvariantResult` is owned by Plan 2's `invariants.ts`, not re-declared here.) |
| `src/main/reports/engine.ts` | Pure, side-effect-free SQL query functions — one per report — taking a `Database` handle + args, returning the typed shapes; the single home of every report equation. `debtAging` builds its FIFO via the shared `reconstructAging` from `src/main/lib/books-math.ts` (Plan 2) |
| `src/main/reports/csv.ts` | `toCsv(rows)` UTF-8-BOM serializer with a formula-injection guard + `exportReportCsv(db, report, period, dir)` that writes the file atomically and returns its path |
| `src/main/routers/reports.ts` | `reportsRouter` — the seven protected tRPC procedures wrapping the engine + csv |
| `src/main/trpc/router.ts` | MODIFY (append-only): register `reports: reportsRouter` on the barrel |
| `src/renderer/i18n/ar.ts` | MODIFY (append-only): add the `reports.*` namespace |
| `src/renderer/stores/root.ts` | MODIFY (append-only): add the `reports` slice (`activeReport`, `period`) |
| `src/renderer/screens/reports/ReportsScreen.tsx` | The 300px report-rail / 1fr content split shell + report switch |
| `src/renderer/screens/reports/ReportRail.tsx` | The left list of six reports (label + question + icon), active highlight |
| `src/renderer/screens/reports/DaySummaryReport.tsx` | StatCard grid: today's sales, profit, new credit, expenses |
| `src/renderer/screens/reports/MonthlyPnlReport.tsx` | The stepped P&L ladder panel |
| `src/renderer/screens/reports/TopItemsReport.tsx` | Two columns: best-sellers vs best-margin |
| `src/renderer/screens/reports/LowStockReport.tsx` | Printable reorder list at variant level |
| `src/renderer/screens/reports/DebtAgingReport.tsx` | FIFO-aged customer debt rows with `DebtAgeBadge` |
| `src/renderer/screens/reports/CashStatementReport.tsx` | Cash movements for a period with a type filter |
| `tests/main/reports/engine.*.test.ts` | Per-report SQL-correctness Vitest against a seeded fixture |
| `tests/main/reports/csv.test.ts` | CSV serialization (incl. formula-injection neutralization) + export-file correctness incl. the failed-write cleanup path |
| `tests/main/routers/reports.test.ts` | Router success/failure/lock for each procedure on an in-memory DB |
| `src/renderer/lib/trpc.ts` | CONSUME (Plan 0): the renderer tRPC client + `RouterOutputs = inferRouterOutputs<AppRouter>` and `RouterInputs = inferRouterInputs<AppRouter>`; every report screen + the store slice reads its row/output types from `RouterOutputs['reports'][...]` and its input types (`ReportName`, `ReportPeriod`) from `RouterInputs['reports']['exportCsv'][...]` (NEVER `src/main/**`) |
| `tests/fixtures/reports-seed.ts` | One deterministic, invariant-consistent fixture (`seedReportsFixture(db)`) reused by every reports test; baked once and never rewritten mid-plan |
| `tests/renderer/screens/reports.test.tsx` | Reports screen renders RTL with the rail and the day-summary StatCards |

---

### Task V3.0: Shared report types + the deterministic test fixture

**Files:**
- Create: `src/main/reports/types.ts`, `tests/fixtures/reports-seed.ts`
- Test: `tests/main/reports/fixture.test.ts`

**Interfaces:**
- Consumes (Plan 0): `openDb(path)`, `runMigrations(db)`, `seed(db)` from `src/main/db/client.ts` + `src/main/db/seed.ts`; the tables `branches, customers, suppliers, items, variants, invoices, invoiceLines, purchases, purchaseLines, cashMovements, dayCloses, stockAdjustments` from `src/main/db/schema.ts`; `businessDate(tsMs)` from `src/main/lib/time.ts`.
- Consumes (Plan 2 seam): `reconstructAging` from `src/main/lib/books-math.ts` (consumed in V3.5, not in this task) and `checkInvariants(db, branchId)` from `src/main/lib/invariants.ts` (consumed in V3.8, not authored here). `InvariantResult` is Plan 2's type — this plan never re-declares it.
- Produces: the type module (`DaySummary`, `Pnl`, `AgingRow`, `TopItemsResult`, `TopItemRow`, `MarginRow`, `LowStockRow`, `CashStatementRow`, `CashStatementFilter`, `ReportPeriod`, `ReportName`) and `seedReportsFixture(db): void` — a deterministic, invariant-consistent fixture every later reports task reads (baked once here, never rewritten).

- [ ] **Step 1: Write the failing fixture test**

```ts
// tests/main/reports/fixture.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture } from '../../fixtures/reports-seed'
import { invoices, cashMovements, customers, items, variants, suppliers } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db) })

it('lays down a deterministic reporting fixture', () => {
  expect(db.select().from(invoices).all().length).toBeGreaterThanOrEqual(4)
  expect(db.select().from(cashMovements).all().length).toBeGreaterThanOrEqual(5)
  expect(db.select().from(customers).all().length).toBeGreaterThanOrEqual(2)
  expect(db.select().from(items).all().length).toBeGreaterThanOrEqual(3)
})

it('bakes the documented invariant-consistent balances (locks fixture drift before any report uses it)', () => {
  // The exact balances the invariant suite (V3.8, Plan 2's equations) expects — asserted HERE, at
  // fixture-definition time with NO dependency on Plan 2's checkInvariants, so a drifted seed is caught
  // immediately instead of only at V3.8 (which is skipped in a Plan-3-only worktree). Keep these in
  // lockstep with V3.8's enumerated expectations.
  const cust = (id: number) => db.select().from(customers).where(eq(customers.id, id)).get()!
  const item = (id: number) => db.select().from(items).where(eq(items.id, id)).get()!
  const variant = (id: number) => db.select().from(variants).where(eq(variants.id, id)).get()!
  const supplier = (id: number) => db.select().from(suppliers).where(eq(suppliers.id, id)).get()!
  expect(cust(1).balance).toBe(30000)   // 30000 credit − 0 paid
  expect(cust(2).balance).toBe(10000)   // 15000 credit + (−5000) credit-return
  expect(item(1).qty).toBe(0)
  expect(item(2).qty).toBe(7)           // 10 purchased − 2 sold + (−1) returned
  expect(variant(1).qty).toBe(-1)       // 0 − 1 sold
  expect(variant(2).qty).toBe(8)
  expect(supplier(1).balance).toBe(0)   // cash purchase, no credit
})
```

- [ ] **Step 2: Run it — expect FAIL** (`reports-seed` missing). Run: `npx vitest run tests/main/reports/fixture.test.ts` — Expected: FAIL with "Cannot find module '../../fixtures/reports-seed'".

- [ ] **Step 3: Implement the types**

```ts
// src/main/reports/types.ts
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

// Plan 1 owns the `Movement` name (cash.listMovements ledger view, with runningBalance).
// Plan 3's cash-statement report row is the DISTINCT CashStatementRow — never reuse the bare name.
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

// InvariantResult is NOT declared here — it is Plan 2's type (src/main/lib/invariants.ts).
```

- [ ] **Step 4: Implement the fixture — ONE invariant-consistent bake.** The fixture is deterministic (fixed timestamps in `Africa/Cairo` business days, all money in قرش) AND satisfies all three balance equations as authored here so NO later task rewrites it. Cover: two sale invoices (one cash, one mixed credit), a quick-sale line (`description`, `unit_cost=0`), a return on the quick-sale line, a partial CREDIT return for customer 2 (negative `on_credit`, so aging must net it), one provisional-cost sale line (`provisional_cost = 1`, cost snapshot at stock ≤ 0 — reports surface it without distorting totals), one purchase that sets `cost_avg` and stocks two units (item 2 + variant 2), expenses, an owner-draw, an opening deposit, a stock adjustment (damage), one low-stock item and one low-stock variant, two customers (one with old debt > 30 days, one recent).

The stock figures are baked to satisfy `qty = Σ purchase − Σ net-sold + Σ adjustments` per unit, and the customer balances to satisfy `balance = Σ on_credit charges − Σ customer_payment` (return invoices' negative `on_credit` count as negative charges). Concretely:
  - Item 2 (رز): purchased 10, sold net = sale#1 (1) + sale#3 (1) = 2, damage adjustment −1 → `qty = 10 − 2 + (−1) = 7`.
  - Item 1 (شاي): no movement → `qty = 0`, but `reorderLevel 5` keeps it low.
  - Variant 1 (54 أسود): sold net 1 (sale#2), no purchase → `qty = 0 − 1 = −1` (negative allowed; still ≤ reorder 3 → low).
  - Variant 2 (56 كحلي): purchased 8 via a second purchase line → `qty = 8` (> reorder 3 → not low).
  - Purchase #1 stocks both item 2 (10 × 10000 = 100000) and variant 2 (8 × 20000 = 160000) → `total = paidCash = 260000`, mirrored by its `purchase_cash` movement.
  - Customer 1: sale#2 credit 30000, no payment, no return → `balance = 30000`.
  - Customer 2: sale#3 credit 15000 + a partial credit return of −5000 → `balance = 10000`.

```ts
// tests/fixtures/reports-seed.ts
import type { openDb } from '../../src/main/db/client'
import {
  branches, customers, suppliers, items, variants,
  invoices, invoiceLines, purchases, purchaseLines,
  cashMovements, stockAdjustments,
} from '../../src/main/db/schema'

type Db = ReturnType<typeof openDb>

// Fixed clock: all timestamps are explicit unix-ms so business_date is deterministic.
// 2026-05-10 12:00 Cairo, 2026-05-25 12:00 Cairo, etc. (Cairo = UTC+2 in May/EEST).
const MAY_05_2026 = Date.UTC(2026, 4, 5, 10, 0)   // 12:00 Cairo
const MAY_10_2026 = Date.UTC(2026, 4, 10, 10, 0)
const MAY_25_2026 = Date.UTC(2026, 4, 25, 10, 0)
const JUN_18_2026 = Date.UTC(2026, 5, 18, 10, 0)  // "today-ish" for aging math

export const FIXTURE = {
  todayMs: JUN_18_2026,
  oldCreditMs: MAY_05_2026,    // > 30 days before JUN_18 → red aging
  recentCreditMs: JUN_18_2026, // 0 days
}

export function seedReportsFixture(db: Db): void {
  // base seed already inserted branch id 1; customers/suppliers carry no branch_id.
  // Customer balances are the cached truth and equal Σ on_credit charges − Σ customer_payment
  // (return invoices' negative on_credit count as negative charges):
  //   customer 1 = sale#2 on_credit 30000 (no payment, no return) = 30000.
  //   customer 2 = sale#3 on_credit 15000 + return#5 on_credit −5000 = 10000.
  db.insert(customers).values([
    { id: 1, name: 'الحاج سامي', balance: 30000 },   // 300.00 ج.م still owed (old)
    { id: 2, name: 'أم خالد', balance: 10000 },       // 100.00 ج.م after a partial credit return
  ]).run()
  db.insert(suppliers).values([{ id: 1, name: 'مخزن النور', balance: 0 }]).run()

  // items: two simple (one low-stock), one model with a low-stock variant.
  // qty baked to satisfy: qty = Σ purchase − Σ net-sold + Σ adjustments (see V3.0 Step 4).
  db.insert(items).values([
    { id: 1, branchId: 1, name: 'شاي العروسة', searchName: 'شاي العروسه', type: 'simple', unit: 'علبة', price: 4000, costAvg: 3000, qty: 0, reorderLevel: 5 },   // no movement → 0; ≤5 → low
    { id: 2, branchId: 1, name: 'رز الضحى', searchName: 'رز الضحي', type: 'simple', unit: 'كيس', price: 13500, costAvg: 10000, qty: 7, reorderLevel: 5 }, // 10 purchased − 2 sold − 1 damaged = 7
    { id: 3, branchId: 1, name: 'عباية كلوش', searchName: 'عبايه كلوش', type: 'model', unit: 'قطعة', price: 0, costAvg: 0, qty: 0, reorderLevel: 0 },
  ]).run()
  db.insert(variants).values([
    { id: 1, itemId: 3, size: '54', color: 'أسود', costAvg: 20000, qty: -1, reorderLevel: 3 }, // 0 purchased − 1 sold = −1; ≤3 → low
    { id: 2, itemId: 3, size: '56', color: 'كحلي', costAvg: 20000, qty: 8, reorderLevel: 3 },  // 8 purchased − 0 sold = 8; >3 → not low
  ]).run()

  // a purchase (cash) that stocks item 2 (10×10000) AND variant 2 (8×20000) — supplier paid cash, no credit.
  db.insert(purchases).values({ id: 1, branchId: 1, no: 1, supplierId: 1, total: 260000, paidCash: 260000, onCredit: 0, createdAt: MAY_05_2026 }).run()
  db.insert(purchaseLines).values([
    { id: 1, purchaseId: 1, itemId: 2, qty: 10, unitCost: 10000, total: 100000 },
    { id: 2, purchaseId: 1, variantId: 2, qty: 8, unitCost: 20000, total: 160000 },
  ]).run()
  db.insert(cashMovements).values({ branchId: 1, type: 'purchase_cash', amount: 260000, refKind: 'purchase', refId: 1, createdAt: MAY_05_2026 }).run()

  // opening deposit (cash in)
  db.insert(cashMovements).values({ branchId: 1, type: 'opening_deposit', amount: 50000, createdAt: MAY_05_2026 }).run()

  // SALE #1 — cash, MAY_25: 1× رز at 13500 (cost 10000) + quick-sale line cost 0.
  db.insert(invoices).values({ id: 1, branchId: 1, no: 1, kind: 'sale', subtotal: 16000, total: 16000, paidCash: 16000, onCredit: 0, createdAt: MAY_25_2026 }).run()
  db.insert(invoiceLines).values([
    { invoiceId: 1, itemId: 2, qty: 1, unitPrice: 13500, unitCost: 10000, total: 13500 },
    { invoiceId: 1, description: 'بيع متنوع', qty: 1, unitPrice: 2500, unitCost: 0, total: 2500 }, // quick sale, cost 0
  ]).run()
  db.insert(cashMovements).values({ branchId: 1, type: 'sale_cash', amount: 16000, refKind: 'invoice', refId: 1, createdAt: MAY_25_2026 }).run()

  // SALE #2 — credit (old), MAY_05 to customer 1: 1× تشكيلة 54 at 30000 (cost 20000), fully on credit.
  db.insert(invoices).values({ id: 2, branchId: 1, no: 2, kind: 'sale', customerId: 1, subtotal: 30000, total: 30000, paidCash: 0, onCredit: 30000, createdAt: MAY_05_2026 }).run()
  db.insert(invoiceLines).values({ invoiceId: 2, variantId: 1, qty: 1, unitPrice: 30000, unitCost: 20000, total: 30000 }).run()

  // SALE #3 — credit (recent), JUN_18 to customer 2: 1× رز at 15000 (cost 10000).
  // Its line is flagged provisional_cost = 1 (cost snapshot taken at stock ≤ 0) so reports surface
  // a provisional-cost note WITHOUT distorting the totals (the cost figure is still the real 10000).
  db.insert(invoices).values({ id: 3, branchId: 1, no: 3, kind: 'sale', customerId: 2, subtotal: 15000, total: 15000, paidCash: 0, onCredit: 15000, createdAt: JUN_18_2026 }).run()
  db.insert(invoiceLines).values({ invoiceId: 3, itemId: 2, qty: 1, unitPrice: 15000, unitCost: 10000, total: 15000, provisionalCost: 1 }).run()

  // RETURN #4 on sale #1 (JUN_18) — quick-sale line returned (mirrors negative). cash out via return_refund (positive amount).
  db.insert(invoices).values({ id: 4, branchId: 1, no: 1, kind: 'return', refInvoiceId: 1, subtotal: -2500, total: -2500, paidCash: -2500, onCredit: 0, createdAt: JUN_18_2026 }).run()
  db.insert(invoiceLines).values({ invoiceId: 4, description: 'بيع متنوع', qty: -1, unitPrice: 2500, unitCost: 0, total: -2500 }).run()
  db.insert(cashMovements).values({ branchId: 1, type: 'return_refund', amount: 2500, refKind: 'invoice', refId: 4, createdAt: JUN_18_2026 }).run()

  // RETURN #5 — partial CREDIT return for customer 2 (JUN_18): a 5000 credit note (description line, cost 0).
  // It carries onCredit −5000 (reduces the credit owed, no cash leg) so aging must net a negative charge.
  db.insert(invoices).values({ id: 5, branchId: 1, no: 2, kind: 'return', refInvoiceId: 3, customerId: 2, subtotal: -5000, total: -5000, paidCash: 0, onCredit: -5000, createdAt: JUN_18_2026 }).run()
  db.insert(invoiceLines).values({ invoiceId: 5, description: 'مرتجع جزئي', qty: -1, unitPrice: 5000, unitCost: 0, total: -5000 }).run()

  // expense (JUN_18) + owner draw (JUN_18)
  db.insert(cashMovements).values({ branchId: 1, type: 'expense', amount: 9300, expenseCategory: 'electricity', note: 'كهربا', createdAt: JUN_18_2026 }).run()
  db.insert(cashMovements).values({ branchId: 1, type: 'owner_draw', amount: 6500, note: 'مصروف بيت', createdAt: JUN_18_2026 }).run()

  // stock adjustment — damage of 1× رز at cost 10000 → value_delta = −10000 (shrinkage loss 10000).
  db.insert(stockAdjustments).values({ branchId: 1, itemId: 2, qtyDelta: -1, unitCostSnapshot: 10000, valueDelta: -10000, reason: 'damage', note: 'اتكسر', createdAt: JUN_18_2026 }).run()
}
```

- [ ] **Step 5: Run it — expect PASS.** Run: `npx vitest run tests/main/reports/fixture.test.ts` — Expected: PASS.

- [ ] **Step 6: Commit**: `git add -A && git commit -m "test: deterministic reporting fixture and report types"`

---

### Task V3.1: Monthly P&L engine (sales − COGS = gross; − expenses − shrinkage = net; owner-draw separate)

**Files:**
- Create: `src/main/reports/engine.ts`
- Test: `tests/main/reports/engine.pnl.test.ts`

**Interfaces:**
- Consumes (Plan 0): the schema tables; `businessDate(tsMs)` from `lib/time.ts`. Consumes (V3.0): `Pnl` type, `seedReportsFixture`.
- Produces: `monthlyPnl(db, month: string): Pnl` — `month` is `YYYY-MM`; a sale/expense/adjustment belongs to the month iff its `businessDate(createdAt)` starts with `month`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/reports/engine.pnl.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture } from '../../fixtures/reports-seed'
import { monthlyPnl } from '../../../src/main/reports/engine'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db) })

it('computes May P&L: sales − COGS = gross, − expenses − shrinkage = net, owner-draw separate', () => {
  // May sales: sale#1 total 16000 (MAY_25) + sale#2 total 30000 (MAY_05) = 46000.
  // May COGS: line costs in May = (1×10000)+(quick 0) [sale#1] + (1×20000) [sale#2] = 30000.
  // No expenses/owner-draw/shrinkage in May (those are JUN_18). gross = 16000.
  const p = monthlyPnl(db, '2026-05')
  expect(p.sales).toBe(46000)
  expect(p.cogs).toBe(30000)
  expect(p.grossProfit).toBe(16000)
  expect(p.expenses).toBe(0)
  expect(p.shrinkage).toBe(0)
  expect(p.netProfit).toBe(16000)
  expect(p.ownerDraw).toBe(0)
  expect(p.provisionalCount).toBe(0) // no provisional-cost line in May
  expect(p.provisionalSubtotal).toBe(0)
})

it('computes June P&L: returns reduce sales+COGS, shrinkage and owner-draw appear', () => {
  // June: sale#3 total 15000; return#4 −2500; return#5 (credit note) −5000 → net sales 7500.
  // COGS June: sale#3 (1×10000) + return#4 quick (0) + return#5 credit-note line (−1×0=0) = 10000.
  // gross = 7500 − 10000 = −2500. expenses 9300. shrinkage 10000 (value_delta −10000 → loss +10000).
  // net = −2500 − 9300 − 10000 = −21800. owner_draw 6500 (separate).
  const p = monthlyPnl(db, '2026-06')
  expect(p.sales).toBe(7500)
  expect(p.cogs).toBe(10000)
  expect(p.grossProfit).toBe(-2500)
  expect(p.expenses).toBe(9300)
  expect(p.shrinkage).toBe(10000)
  expect(p.netProfit).toBe(-21800)
  expect(p.ownerDraw).toBe(6500)
  expect(p.provisionalCount).toBe(1)          // sale#3's line is flagged provisional_cost = 1
  expect(p.provisionalSubtotal).toBe(15000)   // its line total — surfaced, totals unchanged
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/reports/engine.pnl.test.ts` — Expected: FAIL with "Cannot find module '../../../src/main/reports/engine'".

- [ ] **Step 3: Implement the engine (P&L only for now).** All money is INTEGER قرش; we never divide. Both sale invoices and returns carry signed totals/line totals, so summing them yields net figures automatically. The business month is derived per row in JS via `businessDate` (the 6am boundary lives in `lib/time.ts`), then filtered — this keeps a single timezone authority.

```ts
// src/main/reports/engine.ts
import { eq, sql } from 'drizzle-orm'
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
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/reports/engine.pnl.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: monthly p&l report engine"`

---

### Task V3.2: Day-summary engine (today's sales, profit, new credit, expenses, drawer)

**Files:**
- Modify: `src/main/reports/engine.ts`
- Test: `tests/main/reports/engine.daysummary.test.ts`

**Interfaces:**
- Consumes (V3.0): `DaySummary` type; (V3.1) the engine module.
- Produces: `daySummary(db, date: string): DaySummary` — `date` is `YYYY-MM-DD`; rows belong to the day iff `businessDate(createdAt) === date`. `drawerBalance` is the signed cash total up to and including that day.

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/reports/engine.daysummary.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture } from '../../fixtures/reports-seed'
import { daySummary } from '../../../src/main/reports/engine'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db) })

it('summarizes 2026-06-18: net sales, gross, new credit, expenses, drawer', () => {
  // JUN_18 invoices: sale#3 (+15000) + return#4 (−2500) + return#5 (−5000) = 7500 net sales over 3 invoices.
  // COGS that day: sale#3 (1×10000) + return#4 (0) + return#5 (0) = 10000 → gross −2500.
  // new credit that day: Σ on_credit = sale#3 15000 + return#5 −5000 = 10000 (return#4 on_credit 0).
  // expenses that day: 9300.
  const s = daySummary(db, '2026-06-18')
  expect(s.sales).toBe(7500)
  expect(s.invoiceCount).toBe(3)
  expect(s.grossProfit).toBe(-2500)
  expect(s.newCredit).toBe(10000)
  expect(s.expenses).toBe(9300)
})

it('drawer balance is the signed sum of all cash movements up to the day', () => {
  // up to & incl JUN_18: opening +50000, purchase_cash −260000, sale_cash +16000,
  // return_refund −2500, expense −9300, owner_draw −6500 = −212300.
  const s = daySummary(db, '2026-06-18')
  expect(s.drawerBalance).toBe(-212300)
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/reports/engine.daysummary.test.ts` — Expected: FAIL with "daySummary is not a function".

- [ ] **Step 3: Implement `daySummary`.** Append to `engine.ts`. Outflow types push cash out; everything else (plus reversals already store a negative amount) is signed by direction. We define the signed value of a movement once and reuse it.

```ts
// src/main/reports/engine.ts  (append these imports/helpers + function)
import type { DaySummary } from './types'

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
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/reports/engine.daysummary.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: day summary report engine"`

---

### Task V3.3: Top-items engine (best-sellers vs best-margin; quick-sale lines excluded from margin)

**Files:**
- Modify: `src/main/reports/engine.ts`
- Test: `tests/main/reports/engine.topitems.test.ts`

**Interfaces:**
- Consumes (V3.0): `TopItemsResult`, `TopItemRow`, `MarginRow`, `ReportPeriod`.
- Produces: `topItems(db, period: ReportPeriod): TopItemsResult` — aggregates SALE invoice lines (returns net them out) over the period; `bySales` ranks by `salesTotal`, `byMargin` ranks by `margin` and EXCLUDES quick-sale lines (those with `description` set and no item/variant). Both default to the item level; a variant line rolls up to its item.

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/reports/engine.topitems.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture } from '../../fixtures/reports-seed'
import { topItems } from '../../../src/main/reports/engine'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db) })

it('ranks best-sellers including the quick-sale line', () => {
  const r = topItems(db, { kind: 'range', fromMs: Date.UTC(2026, 0, 1), toMs: Date.UTC(2026, 11, 31, 23, 59) })
  // sales by item: رز (item 2): 13500 (sale#1) + 15000 (sale#3) = 28500;
  //   عباية variant 1 (item 3): 30000; quick-sale: 2500 − 2500(return) = 0.
  const byName = Object.fromEntries(r.bySales.map((x) => [x.name, x.salesTotal]))
  expect(byName['رز الضحى']).toBe(28500)
  expect(byName['عباية كلوش']).toBe(30000)
})

it('excludes quick-sale lines from the margin column', () => {
  const r = topItems(db, { kind: 'range', fromMs: Date.UTC(2026, 0, 1), toMs: Date.UTC(2026, 11, 31, 23, 59) })
  // margin رز: (13500−10000)+(15000−10000) = 8500; عباية: 30000−20000 = 10000.
  // the quick-sale "بيع متنوع" line must NOT appear in byMargin.
  const marginNames = r.byMargin.map((x) => x.name)
  expect(marginNames).not.toContain('بيع متنوع')
  const byName = Object.fromEntries(r.byMargin.map((x) => [x.name, x.margin]))
  expect(byName['رز الضحى']).toBe(8500)
  expect(byName['عباية كلوش']).toBe(10000)
})

it('surfaces the count of provisional-cost lines rather than distorting margin', () => {
  const r = topItems(db, { kind: 'range', fromMs: Date.UTC(2026, 0, 1), toMs: Date.UTC(2026, 11, 31, 23, 59) })
  // sale#3's line is flagged provisional_cost = 1; its margin still counts but the report flags it.
  expect(r.provisionalCount).toBe(1)
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/reports/engine.topitems.test.ts` — Expected: FAIL with "topItems is not a function".

- [ ] **Step 3: Implement `topItems`.** Append to `engine.ts`. Resolve the period to a `[fromMs, toMs]` window; group lines by their owning item (a variant line rolls up via `variants.item_id`); quick-sale lines (no item, no variant) get a synthetic key but are dropped from the margin list.

```ts
// src/main/reports/engine.ts  (append)
import { items, variants } from '../db/schema'
import type { TopItemsResult, TopItemRow, MarginRow, ReportPeriod } from './types'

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
    // best-sellers: include quick-sale lines under a synthetic id 0 keyed by description.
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
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/reports/engine.topitems.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: top items report engine, quick-sale excluded from margin"`

---

### Task V3.4: Low-stock engine (printable reorder list at variant level)

**Files:**
- Modify: `src/main/reports/engine.ts`
- Test: `tests/main/reports/engine.lowstock.test.ts`

**Interfaces:**
- Consumes (V3.0): `LowStockRow`.
- Produces: `lowStock(db): LowStockRow[]` — simple items where `qty <= reorder_level`, plus variants where `qty <= reorder_level` (variant-level granularity); model items themselves (whose qty/cost live in variants) are not reported as items. The variant-granular `LowStockRow[]` matches the frozen manifest entry `lowStock()→LowStockRow[]` (variant-granular) exactly — no widening or item-only collapse.

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/reports/engine.lowstock.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture } from '../../fixtures/reports-seed'
import { lowStock } from '../../../src/main/reports/engine'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db) })

it('lists the low simple item and the low variant, at variant granularity', () => {
  const rows = lowStock(db)
  // شاي (item 1) qty 2 <= reorder 5 → low item. رز (item 2) qty 40 > 5 → not.
  // variant 54 أسود qty 1 <= 3 → low. variant 56 كحلي qty 8 > 3 → not.
  const names = rows.map((r) => r.name)
  expect(names).toContain('شاي العروسة')
  expect(names.some((n) => n.includes('54') && n.includes('أسود'))).toBe(true)
  expect(names).not.toContain('رز الضحى')
  expect(rows.find((r) => r.level === 'variant')?.variantId).toBe(1)
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/reports/engine.lowstock.test.ts` — Expected: FAIL with "lowStock is not a function".

- [ ] **Step 3: Implement `lowStock`.** Append to `engine.ts`. A model item's stock lives in its variants, so only `type='simple'` items are reported at item level; every variant is checked individually.

```ts
// src/main/reports/engine.ts  (append)
import type { LowStockRow } from './types'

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
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/reports/engine.lowstock.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: low stock reorder report engine"`

---

### Task V3.5: Debt-aging engine (FIFO-oldest aging of customer debt)

**Files:**
- Modify: `src/main/reports/engine.ts`
- Test: `tests/main/reports/engine.aging.test.ts`

**Interfaces:**
- Consumes (Plan 2 seam): `reconstructAging(creditInvoices: { id: number; createdAt: number; onCredit: number }[], payments: { amount: number }[]): { invoiceId: number; createdAt: number; outstanding: number }[]` from `src/main/lib/books-math.ts` — the SAME pure FIFO reconstruction the customer-balance invariant uses; it nets each credit return's negative `on_credit` as a negative charge so `debtAging` AGREES with `customers.balance = Σ on_credit charges − Σ customer_payment`. This plan IMPORTS it unchanged and never redefines FIFO.
- Consumes (V3.0): `AgingRow`.
- Produces: `debtAging(db, asOfMs: number): AgingRow[]` — for each customer with `balance > 0`, gathers that customer's credit-side invoices (every invoice row's `on_credit`, including return invoices' negative `on_credit`) and their `customer_payment` movements, runs `reconstructAging` to get the still-open invoices oldest-first, and reports the timestamp of the oldest open invoice and its age in whole days as of `asOfMs`. Sorted oldest-first.

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/reports/engine.aging.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture, FIXTURE } from '../../fixtures/reports-seed'
import { debtAging } from '../../../src/main/reports/engine'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db) })

it('ages customer debt FIFO-oldest, oldest first', () => {
  const rows = debtAging(db, FIXTURE.todayMs)
  // customer 1 owes from MAY_05 (old), customer 2 from JUN_18 (recent). Oldest first.
  expect(rows[0].customerId).toBe(1)
  expect(rows[0].ageDays).toBeGreaterThan(30)
  expect(rows[1].customerId).toBe(2)
  expect(rows[1].ageDays).toBe(0)
})

it('nets a partial credit return so aging agrees with the balance invariant', () => {
  // customer 2 has sale#3 on_credit 15000 + the partial credit return#5 on_credit −5000 → 10000 open.
  // The negative on_credit is fed to reconstructAging as a negative charge (same as the invariant),
  // so the surfaced balance equals the cached customers.balance (10000) and the row still ages from
  // the open charge.
  const rows = debtAging(db, FIXTURE.todayMs)
  const c2 = rows.find((r) => r.customerId === 2)!
  expect(c2.balance).toBe(10000)
  expect(c2.oldestUnpaidMs).not.toBeNull()
})

it('allocates a payment to the oldest charge first so age reflects the remaining one', () => {
  // give customer 2 an older charge (10 days) of 5000 and a newer (0 days) of 10000,
  // plus a 5000 payment → oldest fully covered, oldest-unpaid becomes the newer charge (age 0).
  const tenDaysAgo = FIXTURE.todayMs - 10 * 86_400_000
  db.exec(`INSERT INTO invoices (branch_id,no,kind,customer_id,subtotal,total,paid_cash,on_credit,created_at)
           VALUES (1,9,'sale',2,5000,5000,0,5000,${tenDaysAgo})`)
  db.exec(`UPDATE customers SET balance = balance + 5000 WHERE id = 2`)
  db.exec(`INSERT INTO cash_movements (branch_id,type,amount,ref_kind,ref_id,created_at)
           VALUES (1,'customer_payment',5000,'customer',2,${FIXTURE.todayMs})`)
  db.exec(`UPDATE customers SET balance = balance - 5000 WHERE id = 2`)
  const rows = debtAging(db, FIXTURE.todayMs)
  const c2 = rows.find((r) => r.customerId === 2)!
  expect(c2.ageDays).toBe(0) // the 10-day charge was paid off FIFO; only the same-day charge remains
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/reports/engine.aging.test.ts` — Expected: FAIL with "debtAging is not a function".

- [ ] **Step 3: Implement `debtAging`.** Append to `engine.ts`. Delegate the FIFO to the shared `reconstructAging` (Plan 2) so report and invariant never diverge: feed it EVERY credit-side invoice for the customer (sale `on_credit > 0` as charges AND return `on_credit < 0` as negative charges — `reconstructAging` nets them), plus the `customer_payment` movements as the payment lump. The oldest still-open invoice it returns gives the age.

```ts
// src/main/reports/engine.ts  (append)
import { customers } from '../db/schema'
import { reconstructAging } from '../lib/books-math'
import type { AgingRow } from './types'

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
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/reports/engine.aging.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: debt aging report engine, fifo oldest allocation"`

---

### Task V3.6: Cash-statement engine (period + type filter)

**Files:**
- Modify: `src/main/reports/engine.ts`
- Test: `tests/main/reports/engine.cashstatement.test.ts`

**Interfaces:**
- Consumes (V3.0): `CashStatementRow`, `CashStatementFilter`; (V3.2) `signedAmount`.
- Produces: `cashStatement(db, filter: CashStatementFilter): CashStatementRow[]` — cash movements within the optional `[fromMs, toMs]` window and optional `type`, chronological, each row carrying both the stored `amount` and the direction-applied `signed`. (This is the report row, distinct from Plan 1's `Movement`.)

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/reports/engine.cashstatement.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture } from '../../fixtures/reports-seed'
import { cashStatement } from '../../../src/main/reports/engine'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db) })

it('returns all movements chronologically with signed direction', () => {
  const rows = cashStatement(db, {})
  expect(rows.length).toBe(6)
  expect(rows[0].createdAt).toBeLessThanOrEqual(rows[rows.length - 1].createdAt)
  const expense = rows.find((r) => r.type === 'expense')!
  expect(expense.signed).toBe(-9300) // outflow is negative
  const opening = rows.find((r) => r.type === 'opening_deposit')!
  expect(opening.signed).toBe(50000) // inflow is positive
})

it('filters by type', () => {
  const rows = cashStatement(db, { type: 'expense' })
  expect(rows).toHaveLength(1)
  expect(rows[0].type).toBe('expense')
})

it('filters by window', () => {
  const rows = cashStatement(db, { fromMs: Date.UTC(2026, 5, 1), toMs: Date.UTC(2026, 5, 30) })
  // June movements: return_refund, expense, owner_draw = 3.
  expect(rows).toHaveLength(3)
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/reports/engine.cashstatement.test.ts` — Expected: FAIL with "cashStatement is not a function".

- [ ] **Step 3: Implement `cashStatement`.** Append to `engine.ts`.

```ts
// src/main/reports/engine.ts  (append)
import type { CashStatementRow, CashStatementFilter } from './types'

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
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/reports/engine.cashstatement.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: cash statement report engine"`

---

### Task V3.7: CSV export (`exportCsv` per period — e-receipt readiness)

**Files:**
- Create: `src/main/reports/csv.ts`
- Test: `tests/main/reports/csv.test.ts`

**Interfaces:**
- Consumes (V3.0): `ReportName`, `ReportPeriod`; the engine functions; `appError` (Plan 0) for the failed-write path.
- Produces: `toCsv(rows: Record<string, string | number>[]): string` (UTF-8-BOM, comma-quoted, with a formula-injection guard) and `exportReportCsv(db, report: ReportName, period: ReportPeriod, dir: string): string` — writes `<dir>/<report>-<periodLabel>.csv` atomically (stage-then-rename) and returns the absolute path; on a bad dir / write error it throws `appError('INTERNAL','reports.exportFailed')` after removing any partial staging file (no stray or zero-byte output). The `(report, period, dir)` argument shape matches the frozen manifest entry `exportCsv({report,period,dir})→{path}` (the renderer supplies `dir` from a Main save dialog).

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/reports/csv.test.ts
import { it, expect, beforeEach } from 'vitest'
import { readFileSync, existsSync, readdirSync } from 'fs'
import { tmpdir } from 'os'
import { mkdtempSync } from 'fs'
import { join } from 'path'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture } from '../../fixtures/reports-seed'
import { toCsv, exportReportCsv } from '../../../src/main/reports/csv'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db) })

it('serializes rows to BOM-prefixed CSV with quoted fields', () => {
  const csv = toCsv([{ a: 1, b: 'x,y' }, { a: 2, b: 'z' }])
  expect(csv.charCodeAt(0)).toBe(0xfeff)          // UTF-8 BOM for Excel Arabic
  expect(csv).toContain('"a","b"')
  expect(csv).toContain('"x,y"')                  // comma inside a field stays quoted
})

it('writes a cash-statement CSV for a period and returns the path', () => {
  const dir = mkdtempSync(join(tmpdir(), 'yomeya-csv-'))
  const path = exportReportCsv(db, 'cashStatement', { kind: 'month', month: '2026-06' }, dir)
  expect(path.endsWith('.csv')).toBe(true)
  const body = readFileSync(path, 'utf8')
  expect(body).toContain('expense')
})

it('neutralizes a formula-injection field by prefixing an apostrophe', () => {
  const csv = toCsv([{ note: '=cmd|calc', amount: 100 }])
  expect(csv).toContain(`"'=cmd|calc"`) // leading apostrophe defuses the = formula
  // sanity: a benign field is untouched (no spurious apostrophe)
  expect(toCsv([{ note: 'كهربا' }])).toContain('"كهربا"')
})

it('leaves no stray or zero-byte file when the write fails', () => {
  const dir = mkdtempSync(join(tmpdir(), 'yomeya-csv-'))
  const badDir = join(dir, 'does-not-exist') // never created → writeFileSync into it throws
  expect(() => exportReportCsv(db, 'cashStatement', { kind: 'month', month: '2026-06' }, badDir)).toThrow()
  // the parent stays clean: no .csv and no .tmp staging file left behind
  expect(existsSync(badDir)).toBe(false)
  expect(readdirSync(dir)).toEqual([])
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/reports/csv.test.ts` — Expected: FAIL with "Cannot find module '../../../src/main/reports/csv'".

- [ ] **Step 3: Implement `csv.ts`.** Each report serializes its rows; the period becomes part of the filename. We resolve a month period to a ms window for the cash statement. Two safety properties are built in: (a) every field is run through a formula-injection guard that prefixes a leading apostrophe to any value starting with `= + - @` (or a tab/CR) so a spreadsheet never executes it; (b) the file is written atomically (stage to `.tmp`, then rename) and, on any write failure, the staging file is removed and an `appError('INTERNAL','reports.exportFailed')` is thrown — never a stray or zero-byte `.csv`.

```ts
// src/main/reports/csv.ts
import { writeFileSync, renameSync, rmSync } from 'fs'
import { join } from 'path'
import type { openDb } from '../db/client'
import type { ReportName, ReportPeriod } from './types'
import { appError } from '../trpc/errors'
import { daySummary, monthlyPnl, topItems, lowStock, debtAging, cashStatement } from './engine'

type Db = ReturnType<typeof openDb>
type Row = Record<string, string | number>

// CSV formula-injection guard: a cell starting with = + - @ (or a tab/CR that Excel may strip to one)
// is prefixed with a leading apostrophe so a spreadsheet treats it as text, never a formula.
function neutralizeInjection(s: string): string {
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
}

function field(v: string | number): string {
  const guarded = neutralizeInjection(String(v))
  return `"${guarded.replace(/"/g, '""')}"`
}

export function toCsv(rows: Row[]): string {
  if (rows.length === 0) return '﻿'
  const headers = Object.keys(rows[0])
  const head = headers.map(field).join(',')
  const body = rows.map((r) => headers.map((h) => field(r[h])).join(',')).join('\r\n')
  return `﻿${head}\r\n${body}`
}

function monthWindow(month: string): { fromMs: number; toMs: number } {
  const [y, m] = month.split('-').map(Number)
  return { fromMs: Date.UTC(y, m - 1, 1), toMs: Date.UTC(y, m, 0, 23, 59, 59, 999) }
}

function periodLabel(period: ReportPeriod): string {
  if (period.kind === 'day') return period.date
  if (period.kind === 'month') return period.month
  return `${period.fromMs}-${period.toMs}`
}

function reportRows(db: Db, report: ReportName, period: ReportPeriod): Row[] {
  switch (report) {
    case 'daySummary': {
      const d = daySummary(db, period.kind === 'day' ? period.date : periodLabel(period))
      return [d as unknown as Row]
    }
    case 'monthlyPnl': {
      const p = monthlyPnl(db, period.kind === 'month' ? period.month : periodLabel(period))
      return [p as unknown as Row]
    }
    case 'topItems':
      return topItems(db, period).bySales as unknown as Row[]
    case 'lowStock':
      return lowStock(db) as unknown as Row[]
    case 'debtAging':
      return debtAging(db, Date.now()) as unknown as Row[]
    case 'cashStatement': {
      const win = period.kind === 'month' ? monthWindow(period.month)
        : period.kind === 'range' ? { fromMs: period.fromMs, toMs: period.toMs }
        : { fromMs: undefined, toMs: undefined }
      return cashStatement(db, win) as unknown as Row[]
    }
  }
}

export function exportReportCsv(db: Db, report: ReportName, period: ReportPeriod, dir: string): string {
  const csv = toCsv(reportRows(db, report, period))
  const path = join(dir, `${report}-${periodLabel(period)}.csv`)
  // Atomic write: stage to a sibling .tmp then rename. A bad dir / write error throws, and we
  // delete the partial staging file so NO stray or zero-byte .csv is ever left behind.
  const tmp = `${path}.tmp`
  try {
    writeFileSync(tmp, csv, 'utf8')
    renameSync(tmp, path)
  } catch (e) {
    try { rmSync(tmp, { force: true }) } catch { /* nothing to clean */ }
    throw appError('INTERNAL', 'reports.exportFailed', { dir, cause: String(e) })
  }
  return path
}
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/reports/csv.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: csv export of reports per period"`

---

### Task V3.8: Consume the shared invariant check for a report cross-check

**Files:**
- Create: `tests/main/reports/invariants-crosscheck.test.ts`
- (No new module — this plan does NOT author any invariant module.)

**Interfaces:**
- Consumes (Plan 2 seam): `checkInvariants(db, branchId): InvariantResult` from `src/main/lib/invariants.ts`. Plan 2 OWNS this function, its build-failing suite (`tests/main/invariants/*.test.ts`), and the three balance equations; this plan only IMPORTS it to cross-check that the derived reports rest on a consistent ledger. `InvariantResult` is Plan 2's type — never re-declared here. The light at-close drawer check belongs to Plan 1's `closeDay` (it writes the result to `app_meta`/the snapshot manifest); Plan 3 neither authors nor re-implements it.
- Produces: nothing new in `src/main/**`. A single consumer test proving the reporting fixture is invariant-consistent (so report figures are trustworthy) and that the imported check flags a deliberately corrupted ledger.

> Why no module here: the earlier draft re-authored `checkInvariants` (and a buggy supplier-balance equation) inside `src/main/reports/invariants.ts`. The frozen Cross-Plan Seam Contract assigns that function — and the build-failing suite — to Plan 2's `src/main/lib/invariants.ts`. Re-authoring it would fork the equation and the `InvariantResult` type. Plan 3 imports, asserts against the SAME fixture used by the reports, and stops there.

- [ ] **Step 1: Write the failing cross-check test**

```ts
// tests/main/reports/invariants-crosscheck.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture } from '../../fixtures/reports-seed'
import { checkInvariants } from '../../../src/main/lib/invariants'

const BRANCH = 1
let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db) })

it('the reporting fixture is invariant-consistent (reports rest on a sound ledger)', () => {
  const r = checkInvariants(db, BRANCH)
  expect(r.ok).toBe(true)
  expect(r.failures).toEqual([])
})

it('the imported check flags a corrupted customer balance', () => {
  db.exec(`UPDATE customers SET balance = balance + 100 WHERE id = 1`)
  const r = checkInvariants(db, BRANCH)
  expect(r.ok).toBe(false)
})
```

- [ ] **Step 2: Run it — expect FAIL** until Plan 2 has landed `src/main/lib/invariants.ts` in this worktree. Run: `npx vitest run tests/main/reports/invariants-crosscheck.test.ts` — Expected: FAIL with "Cannot find module '../../../src/main/lib/invariants'" (the seam belongs to Plan 2). When Plans 2 and 3 share a worktree this test passes; in a Plan-3-only worktree it is skipped via the integration gate, not by re-authoring the module.

- [ ] **Step 3: Confirm the fixture matches Plan 2's equations — adjust nothing in the fixture.** The V3.0 fixture is already baked invariant-consistent against the exact equations the seam contract freezes (drawer = Σ signed movements; each customer balance = Σ `on_credit` charges − Σ `customer_payment`, with return invoices' negative `on_credit` as negative charges; each unit qty = Σ purchases − Σ sales + Σ returns ± Σ adjustments). Specifically, with the V3.0 bake: customer 1 = `30000 − 0 = 30000`; customer 2 = `15000 + (−5000) − 0 = 10000`; item 2 `qty = 10 − 2 + (−1) = 7`; item 1 `qty = 0`; variant 1 `qty = 0 − 1 = −1`; variant 2 `qty = 8 − 0 = 8`; supplier 1 = `0` (cash purchase, no credit). Do NOT rewrite the fixture — it was baked once in V3.0 for exactly this reason.

- [ ] **Step 4: Run it — expect PASS once the Plan 2 seam is present.** Run: `npx vitest run tests/main/reports/invariants-crosscheck.test.ts` — Expected: PASS in a shared worktree.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "test: cross-check reports against the shared invariant suite"`

---

### Task V3.9: Reports router — the seven protected procedures

**Files:**
- Create: `src/main/routers/reports.ts`
- Modify: `src/main/trpc/router.ts` (append-only: register `reports`)
- Test: `tests/main/routers/reports.test.ts`

**Interfaces:**
- Consumes (Plan 0): `router`, `protectedProcedure` from `trpc/router.ts`; `appError` from `trpc/errors.ts`; `Ctx`; `createCaller`; `app` from electron for `app.getPath` is NOT used here — the export dir is passed in the input. Consumes (V3.1–V3.7): all engine functions + `exportReportCsv`.
- Produces: `reportsRouter` with `daySummary({date?})→DaySummary`, `monthlyPnl({month})→Pnl`, `topItems({period})→TopItemsResult`, `lowStock()→LowStockRow[]` (variant-granular), `debtAging()→AgingRow[]`, `cashStatement({filter})→CashStatementRow[]` (distinct from Plan 1's `Movement`), `exportCsv({report,period,dir})→{path}` — all protected.

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/routers/reports.test.ts
import { it, expect, beforeEach } from 'vitest'
import { tmpdir } from 'os'
import { mkdtempSync } from 'fs'
import { join } from 'path'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture } from '../../fixtures/reports-seed'
import { createCaller } from '../../../src/main/trpc/router'
import { __resetTokens } from '../../../src/main/auth/tokens'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db); __resetTokens() })

it('daySummary returns the day figures (open until a PIN is set)', async () => {
  const caller = createCaller({ db, token: null })
  const s = await caller.reports.daySummary({ date: '2026-06-18' })
  expect(s.sales).toBe(7500) // sale#3 15000 − return#4 2500 − return#5 5000
  expect(s.expenses).toBe(9300)
})

it('monthlyPnl computes the ladder', async () => {
  const caller = createCaller({ db, token: null })
  const p = await caller.reports.monthlyPnl({ month: '2026-05' })
  expect(p.grossProfit).toBe(16000)
  expect(p.netProfit).toBe(16000)
})

it('lowStock and debtAging return arrays', async () => {
  const caller = createCaller({ db, token: null })
  expect(Array.isArray(await caller.reports.lowStock())).toBe(true)
  const aging = await caller.reports.debtAging()
  expect(aging[0].customerId).toBe(1)
})

it('rejects when a PIN is configured and no token is presented', async () => {
  const open = createCaller({ db, token: null })
  await open.settings.setPin({ pin: '1234' })
  await expect(createCaller({ db, token: null }).reports.daySummary({})).rejects.toThrow()
})

it('exportCsv writes a file and returns its path', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'yomeya-rpt-'))
  const caller = createCaller({ db, token: null })
  const { path } = await caller.reports.exportCsv({ report: 'cashStatement', period: { kind: 'month', month: '2026-06' }, dir })
  expect(path.endsWith('.csv')).toBe(true)
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/routers/reports.test.ts` — Expected: FAIL with "Cannot read properties of undefined (reading 'daySummary')" (router not registered).

- [ ] **Step 3: Implement the router + register it.** `daySummary` defaults to today's business date when no `date` given; `topItems` and `cashStatement` accept the `ReportPeriod`/filter zod shapes. The export `dir` is supplied by the renderer (which obtains it from a save dialog in the Main process elsewhere); for v1 the procedure trusts the validated path.

```ts
// src/main/routers/reports.ts
import { z } from 'zod'
import { router, protectedProcedure } from '../trpc/router'
import { businessDate, now } from '../lib/time'
import {
  daySummary, monthlyPnl, topItems, lowStock, debtAging, cashStatement,
} from '../reports/engine'
import { exportReportCsv } from '../reports/csv'

const periodSchema = z.union([
  z.object({ kind: z.literal('day'), date: z.string() }),
  z.object({ kind: z.literal('month'), month: z.string() }),
  z.object({ kind: z.literal('range'), fromMs: z.number().int(), toMs: z.number().int() }),
])

const reportNameSchema = z.enum(['daySummary', 'monthlyPnl', 'topItems', 'lowStock', 'debtAging', 'cashStatement'])

export const reportsRouter = router({
  daySummary: protectedProcedure
    .input(z.object({ date: z.string().optional() }))
    .query(({ ctx, input }) => daySummary(ctx.db, input.date ?? businessDate(now()))),

  monthlyPnl: protectedProcedure
    .input(z.object({ month: z.string() }))
    .query(({ ctx, input }) => monthlyPnl(ctx.db, input.month)),

  topItems: protectedProcedure
    .input(z.object({ period: periodSchema }))
    .query(({ ctx, input }) => topItems(ctx.db, input.period)),

  lowStock: protectedProcedure.query(({ ctx }) => lowStock(ctx.db)),

  debtAging: protectedProcedure.query(({ ctx }) => debtAging(ctx.db, now())),

  cashStatement: protectedProcedure
    .input(z.object({ filter: z.object({ fromMs: z.number().int().optional(), toMs: z.number().int().optional(), type: z.string().optional() }) }))
    .query(({ ctx, input }) => cashStatement(ctx.db, input.filter)),

  exportCsv: protectedProcedure
    .input(z.object({ report: reportNameSchema, period: periodSchema, dir: z.string() }))
    .mutation(({ ctx, input }) => ({ path: exportReportCsv(ctx.db, input.report, input.period, input.dir) })),
})
```

  Then append-only edit `src/main/trpc/router.ts`: import `reportsRouter` and add `reports: reportsRouter` to the `appRouter = router({ ... })` object (next to `settings`), leaving every existing entry untouched.

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/routers/reports.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: reports router with six derived reports and csv export"`

---

### Task V3.10: i18n `reports.*` namespace + store slice (append-only)

**Files:**
- Modify: `src/renderer/i18n/ar.ts` (append-only), `src/renderer/stores/root.ts` (append-only)
- Test: `tests/renderer/reports-i18n.test.ts`

**Interfaces:**
- Consumes (Plan 0): `t`, `TKey` from `i18n`; `useAppStore` shape from `stores/root.ts`; `RouterInputs = inferRouterInputs<AppRouter>` from `src/renderer/lib/trpc.ts` (for the slice's `ReportName`/`ReportPeriod` — NEVER `src/main/**`).
- Produces: the `reports` key namespace (titles, the six report labels + questions, the P&L ladder labels, the provisional-cost note, table headers, empty/loading copy, export button) and a `reports` store slice (`{ activeReport: ReportName; period: ReportPeriod; setActiveReport; setPeriod }`) whose `ReportName`/`ReportPeriod` are the inferred-input types, not domain-module imports. `ReportsSlice` is a renderer store interface only — it is NOT part of the reports types module's produced surface.

- [ ] **Step 1: Write the failing test**

```ts
// @vitest-environment jsdom
// tests/renderer/reports-i18n.test.ts
import { it, expect } from 'vitest'
import { t } from '../../src/renderer/i18n'

it('resolves the reports namespace keys', () => {
  expect(t('reports.title')).toBe('التقارير')
  expect(t('reports.question')).toBe('المحل كسبان ولا خسران؟')
  expect(t('reports.pnl.net')).toBe('الصافي — انت كسبان')
  expect(t('reports.list.daySummary')).toBe('ملخص اليوم')
})
```

- [ ] **Step 2: Run it — expect FAIL + typecheck error** (keys missing). Run: `npx vitest run tests/renderer/reports-i18n.test.ts` — Expected: FAIL (TKey union has no `reports.*`).

- [ ] **Step 3: Append the namespace + slice.** Append a `reports` object to the `dict` const in `ar.ts` (do not touch existing keys). The exact entries the test and screens consume:

```ts
// src/renderer/i18n/ar.ts  — add this property to the existing `dict` object (append-only)
  reports: {
    title: 'التقارير',
    question: 'المحل كسبان ولا خسران؟',
    listHeading: '6 تقارير جاهزة',
    export: 'تصدير CSV',
    exportFailed: 'مقدرناش نحفظ الملف — اختار مكان تاني وجرّب.',
    loading: 'بنحمّل...',
    list: {
      daySummary: 'ملخص اليوم',
      monthlyPnl: 'الأرباح والخسائر',
      topItems: 'الأكثر مبيعًا والأكثر ربحًا',
      lowStock: 'النواقص',
      debtAging: 'الديون وأعمارها',
      cashStatement: 'كشف الخزنة',
    },
    listSub: {
      daySummary: 'النهارده طلع إيه؟',
      monthlyPnl: 'كسبان ولا خسران؟',
      topItems: 'أركّز على إيه؟',
      lowStock: 'أطلب إيه من المورد؟',
      debtAging: 'أحصّل من مين؟',
      cashStatement: 'الفلوس راحت فين؟',
    },
    day: {
      sales: 'بعت بكام النهارده؟',
      invoiceCount: 'فاتورة',
      profit: 'ربح البضاعة',
      newCredit: 'ديون جديدة (آجل)',
      expenses: 'مصروفات اليوم',
      empty: 'لسه مفيش حركة النهارده.',
    },
    pnl: {
      heading: 'الأرباح والخسائر',
      sales: 'بعت بكام؟',
      cogs: 'تمن البضاعة اللي اتباعت',
      gross: 'ربح البضاعة',
      expenses: 'مصروفات المحل',
      shrinkage: 'تالف وفرق جرد',
      net: 'الصافي — انت كسبان',
      netLoss: 'الصافي — انت خسران',
      ownerDraw: 'سحب شخصي (سطر لوحده، مش مصروف)',
      footnote: 'المعادلة البسيطة نفسها اللي في دماغك — من غير ولا مصطلح محاسبي.',
    },
    provisionalNote: 'في أصناف اتباعت والمخزن صفر، فالتكلفة تقديرية والربح ممكن يتعدّل.',
    top: {
      bestSellers: 'الأكثر مبيعًا',
      bestMargin: 'الأكثر ربحًا',
      qty: 'الكمية',
      sales: 'المبيعات',
      margin: 'الربح',
      empty: 'لسه مفيش مبيعات في الفترة دي.',
    },
    low: {
      heading: 'النواقص',
      name: 'الصنف',
      qty: 'المتبقي',
      reorder: 'حد الطلب',
      print: 'اطبع قائمة الطلب',
      empty: 'كل حاجة متوفرة — مفيش نواقص.',
    },
    debt: {
      name: 'العميل',
      balance: 'ليك عنده',
      age: 'العمر',
      empty: 'مفيش ديون مفتوحة.',
    },
    cash: {
      type: 'نوع الحركة',
      amount: 'المبلغ',
      note: 'السبب',
      date: 'التاريخ',
      filterAll: 'كل الحركات',
      empty: 'مفيش حركات في الفترة دي.',
    },
  },
```

  Then append the slice to the Zustand root (do not rewrite existing slices):

```ts
// src/renderer/stores/root.ts  — extend the store creator with this slice (append-only)
// Input types come from the inferred AppRouter surface, never from src/main/**.
import type { RouterInputs } from '../lib/trpc'

type ReportName = RouterInputs['reports']['exportCsv']['report']
type ReportPeriod = RouterInputs['reports']['exportCsv']['period']

export interface ReportsSlice {
  activeReport: ReportName
  period: ReportPeriod
  setActiveReport: (r: ReportName) => void
  setPeriod: (p: ReportPeriod) => void
}

// inside the create<...>()((set) => ({ ...existing, ...this })):
//   activeReport: 'daySummary',
//   period: { kind: 'month', month: new Date().toISOString().slice(0, 7) },
//   setActiveReport: (r) => set({ activeReport: r }),
//   setPeriod: (p) => set({ period: p }),
```

- [ ] **Step 4: Run it — expect PASS + typecheck.** Run: `npx vitest run tests/renderer/reports-i18n.test.ts && npx tsc --noEmit` — Expected: PASS. The `tsc --noEmit` is the gate that proves the store slice's `ReportName`/`ReportPeriod` resolve from `RouterInputs<AppRouter>` (a renderer file consuming inferred types) and that NO renderer file imports from `src/main/**`.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: reports i18n namespace and store slice"`

---

### Task V3.11: Reports screen shell + report rail + day-summary report

**Files:**
- Create: `src/renderer/screens/reports/ReportsScreen.tsx`, `ReportRail.tsx`, `DaySummaryReport.tsx`
- Modify: `src/renderer/app/nav.ts` is already seeded with `reports` in Wave 0 — no change. Wire `ReportsScreen` into the Shell route switch ONLY if Wave 0 left a placeholder; otherwise the Shell already maps the `reports` route to its screen folder's default export — export `ReportsScreen` as default.
- Test: `tests/renderer/screens/reports.test.tsx`

**Interfaces:**
- Consumes (Plan 0): `StatCard`, `EmptyState` from `components`; `t` from `i18n`; `useAppStore`; the tRPC client hooks. Consumes (V3.9/V3.10): `reports.daySummary`, the `reports` slice.
- Produces: `ReportsScreen` (default export), `ReportRail`, `DaySummaryReport`.

- [ ] **Step 1: Write the failing test**

```tsx
// @vitest-environment jsdom
// tests/renderer/screens/reports.test.tsx
import { render, screen } from '@testing-library/react'
import { it, expect, vi } from 'vitest'
import { ReportRail } from '../../../src/renderer/screens/reports/ReportRail'

it('renders the six-report rail with the day-summary label', () => {
  render(<ReportRail active="daySummary" onSelect={vi.fn()} />)
  expect(screen.getByText('ملخص اليوم')).toBeTruthy()
  expect(screen.getByText('الأرباح والخسائر')).toBeTruthy()
  expect(screen.getByText('كشف الخزنة')).toBeTruthy()
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/renderer/screens/reports.test.tsx` — Expected: FAIL with "Cannot find module ... ReportRail".

- [ ] **Step 3: Implement the rail, the screen shell, and the day-summary report.** The rail is a 300px panel listing the six reports (each: icon + bold label + question sub); the screen is a `grid` with `300px 1fr` (RTL puts the rail on the right). All money props are passed in قرش to `StatCard` with `money`.

```tsx
// src/renderer/screens/reports/ReportRail.tsx
import { Sun, Scale, Trophy, Boxes, NotebookTabs, Wallet } from 'lucide-react'
import { t } from '../../i18n'
import type { RouterInputs } from '../../lib/trpc'

type ReportName = RouterInputs['reports']['exportCsv']['report']

const REPORTS: { key: ReportName; Icon: typeof Sun }[] = [
  { key: 'daySummary', Icon: Sun },
  { key: 'monthlyPnl', Icon: Scale },
  { key: 'topItems', Icon: Trophy },
  { key: 'lowStock', Icon: Boxes },
  { key: 'debtAging', Icon: NotebookTabs },
  { key: 'cashStatement', Icon: Wallet },
]

export function ReportRail({ active, onSelect }: { active: ReportName; onSelect: (r: ReportName) => void }) {
  return (
    <nav aria-label={t('reports.listHeading')} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <h2>{t('reports.listHeading')}</h2>
      {REPORTS.map(({ key, Icon }) => (
        <button
          key={key}
          type="button"
          aria-current={active === key}
          onClick={() => onSelect(key)}
          style={{ background: active === key ? 'var(--row-active)' : 'transparent', textAlign: 'start' }}
        >
          <Icon size={18} aria-hidden />
          <span>{t(`reports.list.${key}` as const)}</span>
          <small>{t(`reports.listSub.${key}` as const)}</small>
        </button>
      ))}
    </nav>
  )
}
```

```tsx
// src/renderer/screens/reports/DaySummaryReport.tsx
import { StatCard, EmptyState } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'

export function DaySummaryReport() {
  const q = trpc.reports.daySummary.useQuery({})
  if (q.isLoading) return <div>{t('reports.loading')}</div>
  const s = q.data!
  if (s.invoiceCount === 0 && s.expenses === 0)
    return <EmptyState title={t('reports.day.empty')} />
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      <StatCard label={t('reports.day.profit')} value={s.grossProfit} money tone="in" />
      <StatCard label={t('reports.day.sales')} value={s.sales} money sub={`${s.invoiceCount} ${t('reports.day.invoiceCount')}`} />
      <StatCard label={t('reports.day.newCredit')} value={s.newCredit} money tone="out" />
      <StatCard label={t('reports.day.expenses')} value={s.expenses} money tone="out" />
    </div>
  )
}
```

```tsx
// src/renderer/screens/reports/ReportsScreen.tsx
import { useAppStore } from '../../stores/root'
import { t } from '../../i18n'
import { ReportRail } from './ReportRail'
import { DaySummaryReport } from './DaySummaryReport'
import { MonthlyPnlReport } from './MonthlyPnlReport'
import { TopItemsReport } from './TopItemsReport'
import { LowStockReport } from './LowStockReport'
import { DebtAgingReport } from './DebtAgingReport'
import { CashStatementReport } from './CashStatementReport'

export default function ReportsScreen() {
  const activeReport = useAppStore((s) => s.activeReport)
  const setActiveReport = useAppStore((s) => s.setActiveReport)
  const content = {
    daySummary: <DaySummaryReport />,
    monthlyPnl: <MonthlyPnlReport />,
    topItems: <TopItemsReport />,
    lowStock: <LowStockReport />,
    debtAging: <DebtAgingReport />,
    cashStatement: <CashStatementReport />,
  }[activeReport]
  return (
    <div>
      <header>
        <h1>{t('reports.title')}</h1>
        <p>{t('reports.question')}</p>
      </header>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 16, padding: 24 }}>
        <section>{content}</section>
        <ReportRail active={activeReport} onSelect={setActiveReport} />
      </div>
    </div>
  )
}
```

  (`trpc` is the renderer tRPC-react client created in Wave 0 at `src/renderer/lib/trpc.ts`; if its path differs, import from the Wave-0 client barrel. The five sibling report components are built in V3.12–V3.13.)

- [ ] **Step 4: Create the five sibling stubs with the FINAL named exports, then run — expect PASS + lint clean.** Because `ReportsScreen` imports the children by NAME, the stubs must export those exact named symbols (not default stubs), so V3.12/V3.13 only fill in their bodies — the import lines never change. Create these five files verbatim:

```tsx
// src/renderer/screens/reports/MonthlyPnlReport.tsx
export function MonthlyPnlReport() { return null }
```
```tsx
// src/renderer/screens/reports/TopItemsReport.tsx
export function TopItemsReport() { return null }
```
```tsx
// src/renderer/screens/reports/LowStockReport.tsx
export function LowStockReport() { return null }
```
```tsx
// src/renderer/screens/reports/DebtAgingReport.tsx
export function DebtAgingReport() { return null }
```
```tsx
// src/renderer/screens/reports/CashStatementReport.tsx
export function CashStatementReport() { return null }
```

  Run: `npx vitest run tests/renderer/screens/reports.test.tsx && npx oxlint --config .oxlintrc.json src/renderer/screens/reports` — Expected: PASS. (V3.12 replaces the `MonthlyPnlReport`/`TopItemsReport` bodies; V3.13 replaces the other three. The named exports match the final ones, so no import in `ReportsScreen` is ever rewritten.)

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: reports screen shell, report rail, day summary"`

---

### Task V3.12: Monthly P&L + top-items report screens

**Files:**
- Replace the V3.11 stub bodies of: `src/renderer/screens/reports/MonthlyPnlReport.tsx`, `TopItemsReport.tsx` (the files already exist as named-export stubs; fill in their bodies, keep the export names)
- Test: `tests/renderer/screens/reports-pnl.test.tsx`

**Interfaces:**
- Consumes (Plan 0): `StatCard`, `MoneyAmount`, `EmptyState`; `t`; `useAppStore`; `trpc`. Consumes (V3.9): `reports.monthlyPnl`, `reports.topItems`.
- Produces: `MonthlyPnlReport`, `TopItemsReport`.

- [ ] **Step 1: Write the failing test**

```tsx
// @vitest-environment jsdom
// tests/renderer/screens/reports-pnl.test.tsx
import { render, screen } from '@testing-library/react'
import { it, expect } from 'vitest'
import { PnlLadder } from '../../../src/renderer/screens/reports/MonthlyPnlReport'

it('renders the stepped ladder with the owner-draw separated below net', () => {
  render(<PnlLadder pnl={{ month: '2026-05', sales: 4640000, cogs: 3000000, grossProfit: 1640000, expenses: 200000, shrinkage: 0, netProfit: 1440000, ownerDraw: 650000, provisionalCount: 0, provisionalSubtotal: 0 }} />)
  expect(screen.getByText('بعت بكام؟')).toBeTruthy()
  expect(screen.getByText(/الصافي/)).toBeTruthy()
  expect(screen.getByText(/سحب شخصي/)).toBeTruthy()
})

it('shows the provisional-cost note only when provisional lines exist', () => {
  render(<PnlLadder pnl={{ month: '2026-06', sales: 7500, cogs: 10000, grossProfit: -2500, expenses: 9300, shrinkage: 10000, netProfit: -21800, ownerDraw: 6500, provisionalCount: 1, provisionalSubtotal: 15000 }} />)
  expect(screen.getByRole('note')).toBeTruthy()
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/renderer/screens/reports-pnl.test.tsx` — Expected: FAIL with "Cannot find module ... MonthlyPnlReport".

- [ ] **Step 3: Implement both screens.** The ladder is a presentational `PnlLadder` (testable without the network) plus a data wrapper. Net flips its label between "كسبان"/"خسران" by sign; owner-draw is a visually separated row below net. Money rendered via `MoneyAmount` in قرش.

```tsx
// src/renderer/screens/reports/MonthlyPnlReport.tsx
import { MoneyAmount } from '../../components'
import { t } from '../../i18n'
import { useAppStore } from '../../stores/root'
import { trpc } from '../../lib/trpc'
import type { RouterOutputs } from '../../lib/trpc'

type Pnl = RouterOutputs['reports']['monthlyPnl']

function Row({ label, value, tone, sub, strong }: { label: string; value: number; tone?: 'in' | 'out'; sub?: string; strong?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: strong ? 800 : 500 }}>
      <span>{label}{sub ? ` ${sub}` : ''}</span>
      <MoneyAmount value={value} tone={tone} />
    </div>
  )
}

export function PnlLadder({ pnl }: { pnl: Pnl }) {
  const positive = pnl.netProfit >= 0
  return (
    <section aria-label={t('reports.pnl.heading')}>
      <h2>{t('reports.pnl.heading')}</h2>
      <Row label={t('reports.pnl.sales')} value={pnl.sales} />
      <Row label={t('reports.pnl.cogs')} value={-pnl.cogs} tone="out" />
      <Row label={t('reports.pnl.gross')} value={pnl.grossProfit} strong />
      <Row label={t('reports.pnl.expenses')} value={-pnl.expenses} tone="out" />
      {pnl.shrinkage > 0 && <Row label={t('reports.pnl.shrinkage')} value={-pnl.shrinkage} tone="out" />}
      <Row label={positive ? t('reports.pnl.net') : t('reports.pnl.netLoss')} value={pnl.netProfit} tone={positive ? 'in' : 'out'} strong />
      <hr />
      <Row label={t('reports.pnl.ownerDraw')} value={-pnl.ownerDraw} tone="out" />
      {pnl.provisionalCount > 0 && <small role="note">{t('reports.provisionalNote')}</small>}
      <small>{t('reports.pnl.footnote')}</small>
    </section>
  )
}

export function MonthlyPnlReport() {
  const period = useAppStore((s) => s.period)
  const month = period.kind === 'month' ? period.month : new Date().toISOString().slice(0, 7)
  const q = trpc.reports.monthlyPnl.useQuery({ month })
  if (q.isLoading) return <div>{t('reports.loading')}</div>
  return <PnlLadder pnl={q.data!} />
}
```

```tsx
// src/renderer/screens/reports/TopItemsReport.tsx
import { MoneyAmount, EmptyState } from '../../components'
import { t } from '../../i18n'
import { useAppStore } from '../../stores/root'
import { trpc } from '../../lib/trpc'

export function TopItemsReport() {
  const period = useAppStore((s) => s.period)
  const q = trpc.reports.topItems.useQuery({ period })
  if (q.isLoading) return <div>{t('reports.loading')}</div>
  const r = q.data!
  if (r.bySales.length === 0) return <EmptyState title={t('reports.top.empty')} />
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      <section>
        <h3>{t('reports.top.bestSellers')}</h3>
        {r.bySales.map((row) => (
          <div key={`s-${row.itemId}`} style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>{row.name} ({row.qtySold} {t('reports.top.qty')})</span>
            <MoneyAmount value={row.salesTotal} />
          </div>
        ))}
      </section>
      <section>
        <h3>{t('reports.top.bestMargin')}</h3>
        {r.byMargin.map((row) => (
          <div key={`m-${row.itemId}`} style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>{row.name}</span>
            <MoneyAmount value={row.margin} tone="in" />
          </div>
        ))}
        {r.provisionalCount > 0 && <small role="note">{t('reports.provisionalNote')}</small>}
      </section>
    </div>
  )
}
```

- [ ] **Step 4: Run it — expect PASS + lint.** Run: `npx vitest run tests/renderer/screens/reports-pnl.test.tsx && npx oxlint --config .oxlintrc.json src/renderer/screens/reports` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: monthly p&l ladder and top-items report screens"`

---

### Task V3.13: Low-stock + debt-aging + cash-statement report screens

**Files:**
- Replace the V3.11 stub bodies of: `src/renderer/screens/reports/LowStockReport.tsx`, `DebtAgingReport.tsx`, `CashStatementReport.tsx` (the files already exist as named-export stubs; fill in their bodies, keep the export names — and add the presentational `LowStockTable`/`DebtAgingTable` named exports)
- Test: `tests/renderer/screens/reports-tables.test.tsx`

**Interfaces:**
- Consumes (Plan 0): `MoneyAmount`, `DebtAgeBadge`, `EmptyState`, `Badge`; `t`; `useAppStore`; `trpc`; `formatDateTime` from `i18n`. Consumes (V3.9): `reports.lowStock`, `reports.debtAging`, `reports.cashStatement`.
- Produces: `LowStockReport`, `DebtAgingReport`, `CashStatementReport`, and a presentational `LowStockTable` / `DebtAgingTable` for unit-testing without the network.

- [ ] **Step 1: Write the failing test**

```tsx
// @vitest-environment jsdom
// tests/renderer/screens/reports-tables.test.tsx
import { render, screen } from '@testing-library/react'
import { it, expect } from 'vitest'
import { LowStockTable } from '../../../src/renderer/screens/reports/LowStockReport'
import { DebtAgingTable } from '../../../src/renderer/screens/reports/DebtAgingReport'

it('renders the printable low-stock rows at variant granularity', () => {
  render(<LowStockTable rows={[
    { level: 'item', itemId: 1, variantId: null, name: 'شاي العروسة', qty: 0, reorderLevel: 5 },
    { level: 'variant', itemId: 3, variantId: 1, name: 'عباية كلوش 54 أسود', qty: -1, reorderLevel: 3 },
  ]} />)
  expect(screen.getByText('شاي العروسة')).toBeTruthy()
  expect(screen.getByText('عباية كلوش 54 أسود')).toBeTruthy()
})

it('renders aged debt with an aging badge oldest-first', () => {
  render(<DebtAgingTable rows={[
    { customerId: 1, name: 'الحاج سامي', balance: 30000, oldestUnpaidMs: 0, ageDays: 44 },
    { customerId: 2, name: 'أم خالد', balance: 15000, oldestUnpaidMs: 0, ageDays: 0 },
  ]} />)
  expect(screen.getByText('الحاج سامي')).toBeTruthy()
  expect(screen.getByText(/متأخر/)).toBeTruthy() // DebtAgeBadge danger copy for > 30 days
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/renderer/screens/reports-tables.test.tsx` — Expected: FAIL with "Cannot find module ... LowStockReport".

- [ ] **Step 3: Implement the three screens.** Low-stock has a print button (`window.print()`); aging uses `DebtAgeBadge days={ageDays}`; cash statement renders a type filter and the running list with signed money (negative shows red via `MoneyAmount tone="out"`).

```tsx
// src/renderer/screens/reports/LowStockReport.tsx
import { EmptyState } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'
import type { RouterOutputs } from '../../lib/trpc'

type LowStockRow = RouterOutputs['reports']['lowStock'][number]

export function LowStockTable({ rows }: { rows: LowStockRow[] }) {
  if (rows.length === 0) return <EmptyState title={t('reports.low.empty')} />
  return (
    <table>
      <thead><tr><th>{t('reports.low.name')}</th><th>{t('reports.low.qty')}</th><th>{t('reports.low.reorder')}</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={`${r.level}-${r.variantId ?? r.itemId}`}>
            <td>{r.name}</td><td>{r.qty}</td><td>{r.reorderLevel}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function LowStockReport() {
  const q = trpc.reports.lowStock.useQuery()
  if (q.isLoading) return <div>{t('reports.loading')}</div>
  return (
    <section>
      <header style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h2>{t('reports.low.heading')}</h2>
        <button type="button" onClick={() => window.print()}>{t('reports.low.print')}</button>
      </header>
      <LowStockTable rows={q.data!} />
    </section>
  )
}
```

```tsx
// src/renderer/screens/reports/DebtAgingReport.tsx
import { MoneyAmount, DebtAgeBadge, EmptyState } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'
import type { RouterOutputs } from '../../lib/trpc'

type AgingRow = RouterOutputs['reports']['debtAging'][number]

export function DebtAgingTable({ rows }: { rows: AgingRow[] }) {
  if (rows.length === 0) return <EmptyState title={t('reports.debt.empty')} />
  return (
    <table>
      <thead><tr><th>{t('reports.debt.name')}</th><th>{t('reports.debt.balance')}</th><th>{t('reports.debt.age')}</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.customerId}>
            <td>{r.name}</td>
            <td><MoneyAmount value={r.balance} tone="out" /></td>
            <td><DebtAgeBadge days={r.ageDays} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function DebtAgingReport() {
  const q = trpc.reports.debtAging.useQuery()
  if (q.isLoading) return <div>{t('reports.loading')}</div>
  return <DebtAgingTable rows={q.data!} />
}
```

```tsx
// src/renderer/screens/reports/CashStatementReport.tsx
import { MoneyAmount, EmptyState } from '../../components'
import { t, formatDateTime } from '../../i18n'
import { useAppStore } from '../../stores/root'
import { trpc } from '../../lib/trpc'

export function CashStatementReport() {
  const period = useAppStore((s) => s.period)
  const filter = period.kind === 'range' ? { fromMs: period.fromMs, toMs: period.toMs } : {}
  const q = trpc.reports.cashStatement.useQuery({ filter })
  if (q.isLoading) return <div>{t('reports.loading')}</div>
  const rows = q.data!
  if (rows.length === 0) return <EmptyState title={t('reports.cash.empty')} />
  return (
    <table>
      <thead><tr><th>{t('reports.cash.date')}</th><th>{t('reports.cash.type')}</th><th>{t('reports.cash.note')}</th><th>{t('reports.cash.amount')}</th></tr></thead>
      <tbody>
        {rows.map((m) => (
          <tr key={m.id}>
            <td>{formatDateTime(m.createdAt)}</td>
            <td>{t(`cash.type.${m.type}` as const)}</td>
            <td>{m.note ?? ''}</td>
            <td><MoneyAmount value={m.signed} tone={m.signed >= 0 ? 'in' : 'out'} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
```

  Note: `cash.type.<type>` keys are owned by the V1.3 cash vertical's `cash.*` namespace. If that namespace is not yet merged in this worktree, render `m.type` directly (English code) only in tests; the integration step swaps to the typed key once `cash.*` lands. Do NOT add `cash.*` keys here (collision discipline — they are owned elsewhere).

- [ ] **Step 4: Run it — expect PASS + lint.** Run: `npx vitest run tests/renderer/screens/reports-tables.test.tsx && npx oxlint --config .oxlintrc.json src/renderer/screens/reports` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: low-stock, debt-aging, cash-statement report screens"`

---

### Task V3.14: Phase gate — full suite, perf budget, cross-check wiring

**Files:**
- Modify: `package.json` (append-only: add a `test:reports` script if not present)
- Test: re-run everything

**Interfaces:**
- Consumes: every task above; the Plan 2-owned `checkInvariants` seam (via the V3.8 cross-check test, when present in the worktree).
- Produces: a green Phase-3 gate.

- [ ] **Step 1: Add the reports + perf check.** Append to `package.json` scripts (do not rewrite existing): `"test:reports": "vitest run tests/main/reports tests/main/routers/reports.test.ts"`. (The build-failing invariant SUITE itself is Plan 2's `test:invariants`; this plan does not author or own that script — it only runs the cross-check test that imports `checkInvariants`.) Add a perf assertion test that the day-summary engine runs under budget on a larger fixture.

```ts
// tests/main/reports/engine.perf.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { items } from '../../../src/main/db/schema'
import { daySummary } from '../../../src/main/reports/engine'

let db: ReturnType<typeof openDb>
beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db)
  const rows = Array.from({ length: 5000 }, (_, i) => ({ branchId: 1, name: `صنف ${i}`, searchName: `صنف ${i}`, type: 'simple' as const, unit: 'قطعة', price: 1000, costAvg: 800, qty: 10, reorderLevel: 2 }))
  db.insert(items).values(rows).run()
})

it('day summary stays well under budget at 5k items', () => {
  const start = performance.now()
  daySummary(db, '2026-06-18')
  expect(performance.now() - start).toBeLessThan(50)
})
```

- [ ] **Step 2: Run the full reports gate.** Run: `npx vitest run tests/main/reports tests/main/routers/reports.test.ts tests/renderer/screens && npx tsc --noEmit && npx oxlint --config .oxlintrc.json src/renderer/screens/reports` — Expected: all PASS.

- [ ] **Step 3: Confirm the report cross-check against the shared invariant.** Run: `npm run test:reports` — Expected: all reports tests PASS. In a worktree that also contains Plan 2's `src/main/lib/invariants.ts`, the V3.8 cross-check test confirms the reporting fixture is invariant-consistent and that the imported `checkInvariants` flags a corrupted balance; in a Plan-3-only worktree that one consumer test is gated at integration (it imports the Plan 2 seam) and is not satisfied by re-authoring the module here.

- [ ] **Step 4: Commit**: `git add -A && git commit -m "test: reports phase gate, perf budget"`

---

## Self-Review

**(1) Spec coverage — every Phase-3 Key-behaviour bullet maps to a task:**
- "daySummary — the day's sales, cash in/out, expenses, drawer" → **V3.2** (engine) + **V3.11** (screen).
- "monthlyPnl — sales − COGS = gross; gross − expenses − shrinkage = net; owner-draw a SEPARATE line BELOW net" → **V3.1** (engine, `netProfit = gross − expenses − shrinkage`, `ownerDraw` separate field) + **V3.12** (`PnlLadder` renders owner-draw below net after an `<hr/>`).
- "topItems — best-sellers vs best-margin in two columns; quick-sale lines (cost=0) EXCLUDED from the margin column" → **V3.3** (engine drops description-only lines from `byMargin`; test asserts `not.toContain('بيع متنوع')`) + **V3.12** (two-column screen).
- "lowStock — printable reorder list at variant level" → **V3.4** (engine, item + variant granularity) + **V3.13** (`window.print()` button).
- "debtAging — FIFO-oldest aging joining credit invoices to payments" → **V3.5** (engine delegates FIFO to the shared `reconstructAging` from Plan 2's `books-math.ts`, netting credit returns' negative `on_credit`, with a partial-credit-return test) + **V3.13** (`DebtAgeBadge`).
- "cashStatement — cash movements for a period with a type filter" → **V3.6** (engine, window + type filter; returns `CashStatementRow[]`, distinct from Plan 1's `Movement`) + **V3.13** (screen).
- "exportCsv({report,period,dir})→{path} per period (e-receipt readiness)" → **V3.7** (engine/csv with a formula-injection guard + atomic write/cleanup on failure) + **V3.9** (router procedure, `dir` from a Main save dialog).
- "the three balance equations (drawer = Σ signed movements; party = Σ statement; unit qty = Σ purchases − sales + returns ± adjustments) are PROVEN, and reports rest on a sound ledger" → owned by Plan 2's `checkInvariants(db, branchId)` + its build-failing suite; **V3.8** IMPORTS that function and cross-checks the reporting fixture (this plan authors no invariant module and no equation).
- "light on-device invariant check at day-close" → belongs to Plan 1's `closeDay` (a light inline drawer check written to `app_meta`/the snapshot manifest). Plan 3 neither authors nor re-implements it; the report screens simply consume the derived figures.
- "all six derived via on-demand SQL; no stored ledger" → every engine function reads only the 16 base tables; no new table, no migration. (Period reports bucket by business-day in-process — see Global Constraints; `created_at` indexes back the SQL-filtered queries and are the documented scale-up path.)
- Perf budget (search ≤50ms @5k units) → **V3.14** perf test.

**(2) Placeholder scan:** No TBD/TODO/"add validation"/"handle edge cases"/"similar to". Every code step shows full code; the five report-screen children are created as named-export stubs in V3.11 (each `export function Name() { return null }`, matching their final names) and have their bodies filled in V3.12/V3.13 — no default-export stub, no import rewrite. The only cross-references are to Plan 0 frozen interfaces (`openDb`, `runMigrations`, `seed`, `businessDate`, `now`, `router`, `protectedProcedure`, `createCaller`, `appError`, the components, `t`, `useAppStore`, the `RouterInputs`/`RouterOutputs` inferred-type accessors), to the Plan 2 seams (`reconstructAging`, `checkInvariants`), and to types/functions defined in an earlier task of THIS plan (engine functions, the report types).

**(3) Type consistency:**
- Procedure names match the FROZEN PROCEDURE MATRIX exactly: `daySummary`, `monthlyPnl`, `topItems`, `lowStock`, `debtAging`, `cashStatement`, `exportCsv` — all protected (`protectedProcedure`), registered as `appRouter.reports`.
- Output type NAMES match the matrix's promised shapes: `DaySummary`, `Pnl`, `AgingRow`, plus the supporting row shapes (`TopItemsResult`/`TopItemRow`/`MarginRow`, `LowStockRow` variant-granular, `CashStatementRow`). `cashStatement` returns `CashStatementRow[]` — the DISTINCT report row, never Plan 1's `Movement` (the bare name is not reused). `topItems` returns `{bySales[],byMargin[],provisionalCount}` (the `TopItemsResult`); `monthlyPnl`'s `Pnl` carries `provisionalCount`/`provisionalSubtotal`. `exportCsv` returns `{path}`.
- Money is INTEGER قرش in every type field and every `StatCard`/`MoneyAmount` prop; the only `/100` is inside `formatMoney` (untouched, in Plan 0). No float in any accumulation — all sums are integer قرش; FIFO uses `Math.min`/`Math.floor` on integer قرش and integer day-counts only.
- `Ctx = { db, token }`, `createCaller(ctx)`, `appError` consumed exactly as Plan 0 defines. `businessDate`/`now` are the sole time authority (the 6am Cairo boundary is never re-implemented here).
- Shared-file edits are append-only: `trpc/router.ts` (add `reports` key), `i18n/ar.ts` (add `reports` namespace — no existing key touched), `stores/root.ts` (add `reports` slice), `package.json` scripts (add `test:reports`). `cash.*` keys are explicitly NOT added here (owned by V1.3); `test:invariants` is Plan 2's script, not added here.

**(4) Round-4 (cross-plan + per-plan review) applied:**
1. **Invariant ownership returned to Plan 2.** V3.8 no longer authors `src/main/reports/invariants.ts`, `checkInvariants`, `writeCloseInvariant`, the three equations, or the buggy supplier equation. It now IMPORTS `checkInvariants(db, branchId)` from `src/main/lib/invariants.ts` for a report cross-check only. The light at-close drawer check is Plan 1's.
2. **debtAging via the shared `reconstructAging`.** V3.5 consumes Plan 2's `reconstructAging(creditInvoices, payments)` from `books-math.ts` with the EXACT frozen signature, feeding every credit-side invoice (including return invoices' negative `on_credit`) so aging agrees with the customer-balance invariant; a partial-credit-return test asserts customer 2 nets to 10000.
3. **`CashStatementRow` name.** The report row is `CashStatementRow[]` everywhere (types, engine, router, Self-Review); Plan 1's `Movement` name is never reused.
4. **`lowStock→LowStockRow[]` (variant-granular)** noted as matching the manifest verbatim.
5. **Provisional-cost surfaced, not hidden.** `Pnl` gains `provisionalCount`/`provisionalSubtotal`; `TopItemsResult` gains `provisionalCount`; engines compute them; a `reports.provisionalNote` i18n note renders in the P&L ladder and top-items margin column when count > 0; fixture flags sale#3's line `provisional_cost = 1` without shifting any total; new engine + screen tests cover it.
6. **Renderer↔Main boundary enforced.** No renderer file imports `src/main/**`; the store slice and every report screen derive their types from `RouterInputs`/`RouterOutputs` (`inferRouterInputs`/`inferRouterOutputs<AppRouter>`) via `src/renderer/lib/trpc.ts`. The V3.10 `tsc --noEmit` is the gate proving a renderer file consumes the inferred types.
7. **CSV hardening.** `toCsv` neutralizes formula-injection (prefixes `'` to fields starting with `= + - @`/tab/CR) with a `'=cmd'` test; `exportReportCsv` writes atomically (stage `.tmp` → rename) and on failure removes the partial file and throws `appError('INTERNAL','reports.exportFailed')`, with a no-stray-file test. `exportCsv({report,period,dir})` matches the manifest; `dir` comes from a Main save dialog.
8. **One fixture, never rewritten.** The invariant-consistent fixture (qty 7/0/−1/8, purchase `total`/`paidCash` 260000, the `purchase_cash` movement 260000) is baked once in V3.0; no later task rewrites it. The drawer expectation was recomputed against it to −212300, and the V3.9 router `daySummary` sales to 7500.
9. **Named-export child stubs.** V3.11 creates the five sibling screens as `export function Name() { return null }` matching their final named exports; V3.12/V3.13 fill bodies without rewriting any import.
10. **`ReportsSlice` scope.** It is a renderer store interface only — explicitly excluded from the reports types module's produced surface.
11. **Doc-silence.** The V3.8 heading and Self-Review prose carry no `ث-` (or any) decision code; no execution step or commit message copies a doc name or code.
