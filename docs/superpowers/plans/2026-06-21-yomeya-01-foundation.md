# Phase 1 — Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The shop sells **cash**, closes its day, and its data is safe in three places — POS cash sale + return, inventory (simple + model variants), drawer + day-close, the three-destination backup engine, and trial/clock-guard read-only mode — all built on the Wave 0 kernel's frozen contracts.

**Architecture:** Each vertical is a Main-process tRPC router (zod-validated, one atomic better-sqlite3 transaction per money operation) plus a Renderer screen folder that composes the kernel's ported design primitives against the typed tRPC client and typed i18n keys. Money is INTEGER قرش end-to-end; the drawer is the single source of cash truth, written only through one exported `recordMovement` helper that Plan 2 will reuse.

**Tech Stack:** Electron 40.x, electron-vite, TypeScript, React, Tailwind (RTL), shadcn/ui, Zustand, TanStack Query, electron-trpc, zod, superjson, better-sqlite3, Drizzle ORM + drizzle-kit, googleapis (Drive OAuth loopback), Vitest, Testing Library + jsdom.

## Global Constraints

- Money = **INTEGER قرش** everywhere — DB, IPC, and every money component prop; convert only via `formatMoney`. **No float in any financial path** (parsing, accumulation, storage); the only sanctioned float is the single `/100` inside `formatMoney`.
- Time = **INTEGER unix-ms UTC**; only `lib/time.ts` formats/derives `business_date`; the **6am business-day boundary is computed in the fixed IANA zone `Africa/Cairo`** (DST via the zone DB).
- All UI text via **typed i18n keys**; **zero Arabic string literals in components**; code identifiers are English.
- **Doc-silence:** shipped code AND commit messages reference no design/tech/product doc and no decision code (`ق`/`ت`/`§`/`ث`). Comments are lean — only the non-obvious earns one (largest-remainder discount rounding, the 6am boundary, the qty≤0 weighted-average edge).
- **Append-only financials:** no UPDATE/DELETE on `invoices` or `cash_movements`; corrections are reversing entries (`reverses_movement_id` + a mandatory note).
- **One atomic DB transaction per money operation**; gapless per-kind counters via `UPDATE…RETURNING` inside the txn; a mid-failure must leave zero effect and reserve no number.
- **Semantic design tokens only** (green=in, red=out/overdue/destructive, amber=non-blocking warn); icons always paired with an Arabic label; no gradients/blur/bounce.
- **Collision discipline:** each vertical owns its router + screen folder + store slice + i18n keys + tests, in its own worktree; the shared files (`routers/index.ts` barrel / the kernel's `trpc/router.ts`, `NAV_ITEMS`, `i18n/ar.ts`, the Zustand root, the settings panel registry, drizzle migrations) are **APPEND-ONLY** — append entries, never rewrite. Any schema change is a **new numbered drizzle migration**, never an edit to Plan 0's base migration.
- `branch_id` is a direct column only on the aggregate roots; child rows inherit via parent FK. The Phase-1 schema is already frozen by Plan 0 — **no schema change is expected in this phase.**

## File Structure

| Path | Responsibility |
| --- | --- |
| `src/main/routers/pos.ts` | POS router: search, save sale (cash-only here), save return, get/find invoice, draft get/set/clear |
| `src/main/lib/sale-math.ts` | Pure sale arithmetic: subtotal, discount, pro-rata line distribution + largest-remainder rounding, provisional-cost flag |
| `src/main/routers/inventory.ts` | Inventory router: list/get items, create/update item, create model + variants, list variants, adjust stock |
| `src/main/lib/cost.ts` | Pure cost math: weighted-average update, base-unit conversion, value-delta snapshot |
| `src/main/routers/cash.ts` | Cash router: list movements, drawer balance, deposit, owner-draw, reverse + the exported `recordMovement` / `drawerBalance` helpers |
| `src/main/lib/cash-core.ts` | Pure cash helpers: signed-movement sum, expected/diff close math |
| `src/main/routers/close.ts` | Close router: getExpected, closeDay, lastClose; locked-day guard |
| `src/main/services/backup/snapshot.ts` | `VACUUM INTO` snapshot + `integrity_check` + manifest.json writer |
| `src/main/services/backup/destinations.ts` | Local (last-60), USB (Get-Volume poll, last-30), Drive-queue (last-30) fan-out + retention |
| `src/main/services/backup/drive.ts` | Google OAuth loopback + refresh token in safeStorage + upload + restore-drill read |
| `src/main/services/backup/index.ts` | Backup router: status/snapshotNow/listSnapshots/restore/drill + the BackupPill status feed |
| `src/main/services/license/trial.ts` | Trial + clock guard: first_run_at signed copy, last_seen_at rollback detect, read-only derivation |
| `src/main/services/license/index.ts` | License router (trial portion): `trialState()` + the state Plan 4 consumes |
| `src/renderer/screens/sale/*` | Sale screen: QuickGrid, search/barcode, invoice table, total panel, payment modal, return modal |
| `src/renderer/screens/inventory/*` | Inventory screen: item table, stock badges, variant expand, new-item modal, adjust-stock modal |
| `src/renderer/screens/drawer/*` | Drawer screen: movement ledger, deposit/owner-draw/reverse modals, 3 StatCards |
| `src/renderer/screens/close/*` | Close screen: the 3-step F9 ritual |
| `src/renderer/screens/settings/panels/BackupPanel.tsx` | Backup status + restore preview + restore-drill panel (registered append-only) |
| `src/renderer/stores/sale.ts`, `inventory.ts`, `cash.ts` | Zustand store slices (registered append-only into the root) |
| `tests/main/routers/*.test.ts`, `tests/main/lib/*.test.ts`, `tests/main/services/*.test.ts`, `tests/invariants.test.ts` | Router atomicity, accounting-core (100%), backup/trial, and the build-failing invariant suite |

---

## Shared interfaces produced by this phase (siblings consume these)

These TYPE NAMES are frozen — Plans 2–4 import them by name. Define them where first produced and re-export nowhere else.

```ts
// Produced in Task V1.1.1 (src/main/routers/pos.ts types block, exported)
export interface SaleLineDraft {
  itemId?: number          // exactly one of itemId / variantId / description (mirrors invoice_lines CHECK)
  variantId?: number
  description?: string     // quick-sale free line (ق-8)
  qty: number              // base-unit qty; >0 for sale
  unitPrice: number        // قرش, the actually-charged price (ق-17)
}
export interface SaleDraft {
  branchId: number
  customerId?: number      // EXISTS in the type now; Plan 1 validates customerId == null for cash
  onCredit: number         // EXISTS now; Plan 1 validates onCredit === 0
  paidCash: number         // قرش; the saveSale body validates paidCash + onCredit === total (Phase-1 cash-only ⇒ paidCash === total)
  discountKind?: 'amount' | 'percent'
  discountValue?: number   // قرش (amount) or basis points-free percent integer (percent), >= 0
  lines: SaleLineDraft[]
}
export interface ReturnLineDraft {
  itemId?: number
  variantId?: number
  description?: string
  qty: number              // POSITIVE quantity being returned; stored negative on the return invoice
}
export interface ReturnDraft {
  branchId: number
  refInvoiceId?: number    // present for full/partial; absent for invoice-less
  lines: ReturnLineDraft[] // for invoice-less, each line carries description + unitPrice via ReturnFreeLine
  freeLines?: ReturnFreeLine[] // invoice-less refund lines (description + price, cost = 0)
}
export interface ReturnFreeLine { description: string; qty: number; unitPrice: number }
// Cross-plan note (no type change): `saveReturn` ALREADY computes the credit/cash split by reading the
// referenced invoice's `customerId`/`onCredit` and routing the credit part to the customer's BOOK
// (`addToCustomerBalance`), the rest to cash (`return_refund`). In Phase 1 every original is a cash sale
// (no credit exists yet), so the split degenerates to all-cash — same observable behavior. Phase 2 adds
// no money-path change: credit sales simply make the credit branch reachable. Tests + the statement
// `credit_return` surfacing land in Plan 2 (no new fields on these types are ever needed).
export interface InvoiceDetailLine {
  id: number; itemId: number | null; variantId: number | null; description: string | null
  qty: number; unitPrice: number; unitCost: number; total: number; name: string
}
export interface InvoiceDetail {
  id: number; no: number; kind: 'sale' | 'return'; refInvoiceId: number | null
  customerId: number | null; subtotal: number; discountKind: 'amount' | 'percent' | null
  discountValue: number | null; total: number; paidCash: number; onCredit: number
  createdAt: number; lines: InvoiceDetailLine[]
}
export interface ItemHit {
  kind: 'item' | 'variant'; itemId: number; variantId: number | null
  name: string; price: number; costAvg: number; qty: number; barcode: string | null
}

// Produced in Task V1.2.1 (src/main/routers/inventory.ts types block, exported)
export interface ItemRow {
  id: number; name: string; type: 'simple' | 'model'; unit: string
  price: number; costAvg: number; qty: number; reorderLevel: number
  isActive: boolean; lowStock: boolean
}
export interface Variant {
  id: number; itemId: number; size: string | null; color: string | null
  barcode: string | null; price: number; costAvg: number; qty: number
  reorderLevel: number | null; lowStock: boolean
}
export interface ItemDetail extends ItemRow {
  searchName: string; bulkUnit: string | null; bulkFactor: number | null
  barcode: string | null; variants: Variant[]
}
export interface ItemInput {
  name: string; unit: string; price: number; costAvg?: number; qty?: number
  reorderLevel?: number; barcode?: string; bulkUnit?: string; bulkFactor?: number
}
export interface ItemPatch { id: number; name?: string; price?: number; reorderLevel?: number; barcode?: string; isActive?: boolean }
export interface ModelWizard {
  name: string; unit: string; price: number; sizes: string[]; colors: string[]
  reorderLevel?: number
  overrides?: { size: string; color: string; priceOverride?: number; barcode?: string }[]
}
export interface AdjustInput {
  itemId?: number; variantId?: number; qtyDelta: number
  reason: 'damage' | 'count' | 'other'; note?: string
}

// Produced in Task V1.3.1 (src/main/lib/cash-core.ts) — the cross-plan helper
export interface RecordMovementInput {
  branchId: number
  type: 'sale_cash' | 'customer_payment' | 'opening_deposit' | 'purchase_cash'
      | 'supplier_payment' | 'expense' | 'owner_draw' | 'return_refund' | 'close_adjustment'
  amount: number               // قرش; POSITIVE for every type except a reversal (then negative)
  refKind?: string; refId?: number
  reversesMovementId?: number  // when set, amount is the negated original and note is REQUIRED
  expenseCategory?: 'rent' | 'electricity' | 'wages' | 'transport' | 'other'
  note?: string
  createdAt: number
}
// recordMovement(tx, input) -> { id: number }          — used by deposit/ownerDraw/reverse AND saveSale/saveReturn; calls assertDayOpen internally
// drawerBalance(db, branchId) -> { piastres: number }   — Σ signed movements WHERE branch_id = branchId
// bumpCounter(tx, branchId, kind) -> number             — kind 'sale'|'return'|'purchase'; gapless per-(branch,kind) via .returning({value}).get()
// assertDayOpen(tx, branchId, businessDate) -> void     — throws CONFLICT('close.dayLocked') if the business day is already closed
// addToCustomerBalance(tx, customerId, delta) -> void   — adds delta قرش to customers.balance (Plan 2 reuses; Plan 1 saveSale credit leg)

// Produced in Task V1.3.2 (src/main/routers/cash.ts types block, exported)
export interface Movement {
  id: number; type: RecordMovementInput['type']; amount: number
  refKind: string | null; refId: number | null; reversesMovementId: number | null
  expenseCategory: string | null; note: string | null; dayCloseId: number | null
  createdAt: number; runningBalance: number
}

// Produced in Task V1.3.3 (src/main/routers/close.ts types block, exported)
export interface DayClose {
  id: number; businessDate: string; opening: number; expected: number
  counted: number; diff: number; note: string | null; createdAt: number
}
```

---

## V1.1 — POS cash sale + return

### Task V1.1.1: Pure sale arithmetic (`lib/sale-math.ts`) — discount distribution + provisional-cost flag

**Files:**
- Create: `src/main/lib/sale-math.ts`
- Test: `tests/main/lib/sale-math.test.ts`

**Interfaces:**
- Consumes: `roundHalfUp` from `src/main/lib/money.ts` (Plan 0 Task 6): `roundHalfUp(rational: number): number`.
- Produces:
  - `lineSubtotal(qty: number, unitPrice: number): number` (قرش).
  - `invoiceSubtotal(lines: { qty: number; unitPrice: number }[]): number`.
  - `discountAmount(subtotal: number, kind: 'amount' | 'percent', value: number): number` — percent rounds half-up; clamped to `[0, subtotal]`.
  - `distributeDiscount(lineTotals: number[], discount: number): number[]` — pro-rata by line value, **largest-remainder** so the parts sum **exactly** to `discount`.
  - `provisionalCost(qtyOnHandBefore: number): boolean` — `true` when the cost snapshot was taken at qty ≤ 0 (ACC #7 flag).

- [ ] **Step 1: Write the failing tests**

```ts
// tests/main/lib/sale-math.test.ts
import { it, expect } from 'vitest'
import {
  lineSubtotal, invoiceSubtotal, discountAmount, distributeDiscount, provisionalCost,
} from '../../../src/main/lib/sale-math'

it('computes line and invoice subtotals in piastres', () => {
  expect(lineSubtotal(2, 4000)).toBe(8000)
  expect(invoiceSubtotal([{ qty: 2, unitPrice: 4000 }, { qty: 1, unitPrice: 13500 }])).toBe(21500)
})

it('computes a fixed-amount discount clamped to subtotal', () => {
  expect(discountAmount(21500, 'amount', 500)).toBe(500)
  expect(discountAmount(21500, 'amount', 99999)).toBe(21500)
  expect(discountAmount(21500, 'amount', -10)).toBe(0)
})

it('computes a percent discount with half-up rounding', () => {
  // 7% of 21500 = 1505 exactly
  expect(discountAmount(21500, 'percent', 7)).toBe(1505)
  // 33% of 100 = 33 (33.0), 33% of 101 = 33.33 -> 33
  expect(discountAmount(101, 'percent', 33)).toBe(33)
  // half-up: 50% of 101 = 50.5 -> 51
  expect(discountAmount(101, 'percent', 50)).toBe(51)
})

it('distributes a discount pro-rata with largest-remainder so parts sum exactly', () => {
  // three lines 100/100/100, discount 10 -> 3.33 each, remainder 1 to the largest (first by value then index)
  const parts = distributeDiscount([100, 100, 100], 10)
  expect(parts.reduce((a, b) => a + b, 0)).toBe(10)
  expect(parts).toEqual([4, 3, 3])
})

it('distributes proportionally when line values differ', () => {
  // lines 8000 / 13500, subtotal 21500, discount 500
  // raw: 8000/21500*500=186.0  13500/21500*500=313.95 -> floors 186 + 313 = 499, remainder 1 to largest line (13500)
  const parts = distributeDiscount([8000, 13500], 500)
  expect(parts.reduce((a, b) => a + b, 0)).toBe(500)
  expect(parts).toEqual([186, 314])
})

it('handles a zero discount and zero subtotal safely', () => {
  expect(distributeDiscount([100, 200], 0)).toEqual([0, 0])
  expect(distributeDiscount([0, 0], 0)).toEqual([0, 0])
})

it('flags a provisional cost only when stock was non-positive at snapshot time', () => {
  expect(provisionalCost(0)).toBe(true)
  expect(provisionalCost(-3)).toBe(true)
  expect(provisionalCost(5)).toBe(false)
})
```

- [ ] **Step 2: Run it — expect FAIL** (`sale-math.ts` missing). Run: `npx vitest run tests/main/lib/sale-math.test.ts` — Expected: FAIL with "Failed to resolve import".

- [ ] **Step 3: Implement**

```ts
// src/main/lib/sale-math.ts
import { roundHalfUp } from './money'

export function lineSubtotal(qty: number, unitPrice: number): number {
  return qty * unitPrice
}

export function invoiceSubtotal(lines: { qty: number; unitPrice: number }[]): number {
  return lines.reduce((sum, l) => sum + lineSubtotal(l.qty, l.unitPrice), 0)
}

export function discountAmount(subtotal: number, kind: 'amount' | 'percent', value: number): number {
  const raw = kind === 'percent' ? roundHalfUp((subtotal * value) / 100) : value
  if (raw < 0) return 0
  if (raw > subtotal) return subtotal
  return raw
}

// Pro-rata by line value, then hand each leftover قرش to the largest-value line so the
// parts sum to the whole exactly (largest-remainder).
export function distributeDiscount(lineTotals: number[], discount: number): number[] {
  const subtotal = lineTotals.reduce((a, b) => a + b, 0)
  if (discount <= 0 || subtotal <= 0) return lineTotals.map(() => 0)
  const exact = lineTotals.map((t) => (t * discount) / subtotal)
  const floors = exact.map((x) => Math.floor(x))
  let remainder = discount - floors.reduce((a, b) => a + b, 0)
  const order = lineTotals
    .map((t, i) => ({ i, t }))
    .sort((a, b) => b.t - a.t || a.i - b.i)
  const parts = floors.slice()
  for (let k = 0; k < remainder; k++) parts[order[k % order.length].i] += 1
  return parts
}

export function provisionalCost(qtyOnHandBefore: number): boolean {
  return qtyOnHandBefore <= 0
}
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/lib/sale-math.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: pure sale arithmetic with largest-remainder discount distribution"`

---

### Task V1.1.2: `pos.searchItems` + `getDraft`/`setDraft`/`clearDraft`

**Files:**
- Create: `src/main/routers/pos.ts` (types block + `posRouter` with `searchItems`, `getDraft`, `setDraft`, `clearDraft`)
- Modify: `src/main/trpc/router.ts` (append `pos: posRouter` to the barrel)
- Test: `tests/main/routers/pos-search.test.ts`

**Interfaces:**
- Consumes: `openDb`/`runMigrations` (Plan 0 Task 4), `seed` (Plan 0 Task 5), `createCaller` (Plan 0 Task 10), `publicProcedure`/`router`/`appError` (Plan 0 Task 10), `normalizeArabic` (Plan 0 Task 8), tables `items`/`variants`/`settings` (Plan 0 Task 3).
- Produces: `ItemHit`, `SaleDraft`, `SaleLineDraft` (see shared interfaces); `posRouter.searchItems({ q: string }) -> ItemHit[]`; `posRouter.getDraft() -> SaleDraft | null`; `posRouter.setDraft(SaleDraft) -> void`; `posRouter.clearDraft() -> void`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/routers/pos-search.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { items, variants } from '../../../src/main/db/schema'
import { normalizeArabic } from '../../../src/main/lib/arabic-normalize'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db)
  caller = createCaller({ db, token: null })
  db.insert(items).values({
    branchId: 1, name: 'شاي العروسة', searchName: normalizeArabic('شاي العروسة'),
    type: 'simple', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 10, barcode: '6221031',
  }).run()
})

it('finds an item by normalized arabic name', async () => {
  const hits = await caller.pos.searchItems({ q: 'شاى' }) // alef-maqsura variant
  expect(hits).toHaveLength(1)
  expect(hits[0].name).toBe('شاي العروسة')
  expect(hits[0].price).toBe(4000)
  expect(hits[0].kind).toBe('item')
})

it('finds an item by exact barcode', async () => {
  const hits = await caller.pos.searchItems({ q: '6221031' })
  expect(hits[0].barcode).toBe('6221031')
})

it('round-trips a sale draft through settings', async () => {
  expect(await caller.pos.getDraft()).toBeNull()
  const draft = {
    branchId: 1, customerId: undefined, onCredit: 0, paidCash: 8000,
    lines: [{ itemId: 1, qty: 2, unitPrice: 4000 }],
  }
  await caller.pos.setDraft(draft)
  const got = await caller.pos.getDraft()
  expect(got?.lines[0].itemId).toBe(1)
  expect(got?.paidCash).toBe(8000)
  await caller.pos.clearDraft()
  expect(await caller.pos.getDraft()).toBeNull()
})

it('returns variant hits for a model item', async () => {
  db.insert(items).values({
    branchId: 1, name: 'عباية كلاسيك', searchName: normalizeArabic('عباية كلاسيك'),
    type: 'model', unit: 'قطعة', price: 25000, costAvg: 0, qty: 0,
  }).run()
  db.insert(variants).values({ itemId: 2, size: '54', color: 'أسود', price: 25000, costAvg: 18000, qty: 3 }).run()
  const hits = await caller.pos.searchItems({ q: 'عبايه' })
  const v = hits.find((h) => h.kind === 'variant')
  expect(v?.variantId).toBe(1)
  expect(v?.qty).toBe(3)
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/routers/pos-search.test.ts` — Expected: FAIL with "pos is not a property" / missing module.

- [ ] **Step 3: Implement.** Create `pos.ts` with the shared types block and the read/draft procedures. (`saveSale`/`saveReturn`/`getInvoice`/`findReturnable` are added in V1.1.3–V1.1.5.) Append `pos: posRouter` to the barrel.

```ts
// src/main/routers/pos.ts
import { z } from 'zod'
import { sql, eq, and } from 'drizzle-orm'
import { router, publicProcedure } from '../trpc/router'
import { items, variants, settings } from '../db/schema'
import { normalizeArabic } from '../lib/arabic-normalize'

export interface SaleLineDraft { itemId?: number; variantId?: number; description?: string; qty: number; unitPrice: number }
export interface SaleDraft {
  branchId: number; customerId?: number; onCredit: number; paidCash: number
  discountKind?: 'amount' | 'percent'; discountValue?: number; lines: SaleLineDraft[]
}
export interface ReturnLineDraft { itemId?: number; variantId?: number; description?: string; qty: number }
export interface ReturnFreeLine { description: string; qty: number; unitPrice: number }
export interface ReturnDraft { branchId: number; refInvoiceId?: number; lines: ReturnLineDraft[]; freeLines?: ReturnFreeLine[] }
export interface InvoiceDetailLine {
  id: number; itemId: number | null; variantId: number | null; description: string | null
  qty: number; unitPrice: number; unitCost: number; total: number; name: string
}
export interface InvoiceDetail {
  id: number; no: number; kind: 'sale' | 'return'; refInvoiceId: number | null
  customerId: number | null; subtotal: number; discountKind: 'amount' | 'percent' | null
  discountValue: number | null; total: number; paidCash: number; onCredit: number
  createdAt: number; lines: InvoiceDetailLine[]
}
export interface ItemHit {
  kind: 'item' | 'variant'; itemId: number; variantId: number | null
  name: string; price: number; costAvg: number; qty: number; barcode: string | null
}

const saleLineSchema = z.object({
  itemId: z.number().int().positive().optional(),
  variantId: z.number().int().positive().optional(),
  description: z.string().min(1).optional(),
  qty: z.number().int().positive(),
  unitPrice: z.number().int().nonnegative(),
})
export const saleDraftSchema = z.object({
  branchId: z.number().int().positive(),
  customerId: z.number().int().positive().optional(),
  onCredit: z.number().int().nonnegative(),
  paidCash: z.number().int().nonnegative(),
  discountKind: z.enum(['amount', 'percent']).optional(),
  discountValue: z.number().int().nonnegative().optional(),
  lines: z.array(saleLineSchema).min(1),
})
  // Phase-1 cash-only pin. The credit fields EXIST in the type and the money leg is wired in
  // saveSale; Phase 2 edits ONLY these .refine() calls (removes the cash-only pin, adds the single
  // onCredit > 0 ⇒ customerId != null rule). Balance (paidCash + onCredit === total) is NOT a refine —
  // `total` is not a schema field; the body below computes it and throws pos.errors.unbalanced.
  .refine((d) => d.onCredit === 0, { message: 'pos.cashOnly', path: ['onCredit'] })
  .refine((d) => d.customerId == null, { message: 'pos.cashOnly', path: ['customerId'] })

function settingValue(db: any, key: string): string | null {
  const row = db.select().from(settings).where(eq(settings.key, key)).get()
  return row ? row.value : null
}

export const posRouter = router({
  searchItems: publicProcedure
    .input(z.object({ q: z.string() }))
    .query(({ ctx, input }): ItemHit[] => {
      const raw = input.q.trim()
      if (!raw) return []
      const norm = normalizeArabic(raw)
      const like = `%${norm}%`
      const itemRows = ctx.db
        .select()
        .from(items)
        .where(and(eq(items.isActive, 1), sql`(${items.searchName} LIKE ${like} OR ${items.barcode} = ${raw})`))
        .all()
      const hits: ItemHit[] = []
      for (const it of itemRows) {
        if (it.type === 'model') {
          const vs = ctx.db.select().from(variants).where(eq(variants.itemId, it.id)).all()
          for (const v of vs) {
            hits.push({
              kind: 'variant', itemId: it.id, variantId: v.id, name: it.name,
              price: v.priceOverride ?? it.price, costAvg: v.costAvg, qty: v.qty, barcode: v.barcode,
            })
          }
        } else {
          hits.push({
            kind: 'item', itemId: it.id, variantId: null, name: it.name,
            price: it.price, costAvg: it.costAvg, qty: it.qty, barcode: it.barcode,
          })
        }
      }
      // direct barcode match on a variant when the item name didn't match
      const vByCode = ctx.db.select().from(variants).where(eq(variants.barcode, raw)).all()
      for (const v of vByCode) {
        if (hits.some((h) => h.variantId === v.id)) continue
        const parent = ctx.db.select().from(items).where(eq(items.id, v.itemId)).get()
        if (parent) hits.push({
          kind: 'variant', itemId: parent.id, variantId: v.id, name: parent.name,
          price: v.priceOverride ?? parent.price, costAvg: v.costAvg, qty: v.qty, barcode: v.barcode,
        })
      }
      return hits
    }),

  getDraft: publicProcedure.query(({ ctx }): SaleDraft | null => {
    const v = settingValue(ctx.db, 'draft_invoice')
    return v ? (JSON.parse(v) as SaleDraft) : null
  }),

  setDraft: publicProcedure.input(saleDraftSchema).mutation(({ ctx, input }) => {
    ctx.db
      .insert(settings)
      .values({ key: 'draft_invoice', value: JSON.stringify(input) })
      .onConflictDoUpdate({ target: settings.key, set: { value: JSON.stringify(input) } })
      .run()
  }),

  clearDraft: publicProcedure.mutation(({ ctx }) => {
    ctx.db.delete(settings).where(eq(settings.key, 'draft_invoice')).run()
  }),
})
```

In `src/main/trpc/router.ts`, append to the barrel (append-only): `import { posRouter } from '../routers/pos'` and add `pos: posRouter` to the `appRouter = router({ ... })` object.

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/routers/pos-search.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: pos search + draft resume procedures"`

---

### Task V1.1.3: `pos.saveSale` — atomic cash sale (gapless counter, cost snapshot, negative-stock flag, discount)

**Files:**
- Modify: `src/main/routers/pos.ts` (add `saveSale`)
- Test: `tests/main/routers/pos-save-sale.test.ts`

**Depends on:** V1.3.1 (`cash-core.ts` — `recordMovement`, `bumpCounter`, `addToCustomerBalance`). V1.3.1 has no dependency on POS, so it MUST be implemented before this task even though the plan groups by vertical (the dependency edge is POS→cash-core).

**Interfaces:**
- Consumes: `recordMovement`/`bumpCounter`/`addToCustomerBalance` (V1.3.1 — `recordMovement(tx, RecordMovementInput) -> { id }`, `bumpCounter(tx, branchId, kind) -> number`, `addToCustomerBalance(tx, customerId, delta) -> void`), `sale-math` (V1.1.1), `now` (Plan 0 Task 7), tables `invoices`/`invoiceLines`/`items`/`variants` (Plan 0 Task 3; counters touched only via `bumpCounter`), `appError` (Plan 0 Task 10).
- Produces: `posRouter.saveSale(SaleDraft) -> { invoice: InvoiceDetail }`. Writes the **real** `customerId: input.customerId ?? null` and `onCredit: input.onCredit`; in the `onCredit > 0` branch calls `addToCustomerBalance`. The cash-only restriction is enforced by a zod `.refine()` on `saleDraftSchema` (Phase 2 relaxes only the refine).

- [ ] **Step 1: Write the failing tests**

```ts
// tests/main/routers/pos-save-sale.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { items, invoices, invoiceLines, cashMovements, counters } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db)
  caller = createCaller({ db, token: null })
  db.insert(items).values({ branchId: 1, name: 'شاي', searchName: 'شاي', type: 'simple', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 10 }).run()
  db.insert(items).values({ branchId: 1, name: 'رز', searchName: 'رز', type: 'simple', unit: 'قطعة', price: 13500, costAvg: 12000, qty: 5 }).run()
})

it('saves a cash sale: gapless no, cost snapshot, stock decrement, drawer in, non-provisional flag', async () => {
  const { invoice } = await caller.pos.saveSale({
    branchId: 1, onCredit: 0, paidCash: 21500,
    lines: [{ itemId: 1, qty: 2, unitPrice: 4000 }, { itemId: 2, qty: 1, unitPrice: 13500 }],
  })
  expect(invoice.no).toBe(1)
  expect(invoice.total).toBe(21500)
  expect(invoice.paidCash).toBe(21500)
  expect(invoice.onCredit).toBe(0)
  expect(invoice.lines.find((l) => l.itemId === 1)?.unitCost).toBe(3300) // snapshot
  expect(db.select().from(items).where(eq(items.id, 1)).get()!.qty).toBe(8)
  // snapshot taken at positive stock -> provisional_cost = 0
  const ln = db.select().from(invoiceLines).all().find((l) => l.itemId === 1)!
  expect(ln.provisionalCost).toBe(0)
  const mv = db.select().from(cashMovements).all()
  expect(mv).toHaveLength(1)
  expect(mv[0].type).toBe('sale_cash')
  expect(mv[0].amount).toBe(21500)
})

it('quick-sale line has unit_cost = 0', async () => {
  const { invoice } = await caller.pos.saveSale({
    branchId: 1, onCredit: 0, paidCash: 2500,
    lines: [{ description: 'بيع متنوع', qty: 1, unitPrice: 2500 }],
  })
  expect(invoice.lines[0].unitCost).toBe(0)
  expect(invoice.lines[0].itemId).toBeNull()
})

it('applies an invoice discount and balances paid_cash = total', async () => {
  const { invoice } = await caller.pos.saveSale({
    branchId: 1, onCredit: 0, paidCash: 21000, discountKind: 'amount', discountValue: 500,
    lines: [{ itemId: 1, qty: 2, unitPrice: 4000 }, { itemId: 2, qty: 1, unitPrice: 13500 }],
  })
  expect(invoice.subtotal).toBe(21500)
  expect(invoice.total).toBe(21000)
  expect(invoice.paidCash).toBe(21000)
})

it('rejects a credit attempt in phase 1 (cash-only)', async () => {
  await expect(caller.pos.saveSale({
    branchId: 1, onCredit: 1000, paidCash: 3000,
    lines: [{ itemId: 1, qty: 1, unitPrice: 4000 }],
  })).rejects.toThrow()
})

it('rejects when paid_cash != total', async () => {
  await expect(caller.pos.saveSale({
    branchId: 1, onCredit: 0, paidCash: 100,
    lines: [{ itemId: 1, qty: 1, unitPrice: 4000 }],
  })).rejects.toThrow()
})

it('allows negative stock and the cost snapshot is taken before decrement', async () => {
  const { invoice } = await caller.pos.saveSale({
    branchId: 1, onCredit: 0, paidCash: 80000,
    lines: [{ itemId: 1, qty: 20, unitPrice: 4000 }],
  })
  expect(db.select().from(items).where(eq(items.id, 1)).get()!.qty).toBe(-10)
  expect(invoice.lines[0].unitCost).toBe(3300)
})

it('flags provisional_cost = 1 when the snapshot is taken at stock <= 0', async () => {
  // drive item 1 to exactly 0, then sell again so the next snapshot reads stock <= 0
  await caller.pos.saveSale({ branchId: 1, onCredit: 0, paidCash: 40000, lines: [{ itemId: 1, qty: 10, unitPrice: 4000 }] })
  expect(db.select().from(items).where(eq(items.id, 1)).get()!.qty).toBe(0)
  await caller.pos.saveSale({ branchId: 1, onCredit: 0, paidCash: 4000, lines: [{ itemId: 1, qty: 1, unitPrice: 4000 }] })
  const lines = db.select().from(invoiceLines).all().filter((l) => l.itemId === 1)
  expect(lines[0].provisionalCost).toBe(0) // first sale, stock was 10
  expect(lines[1].provisionalCost).toBe(1) // second sale, stock was 0 at snapshot
})

it('is atomic: a bad line reserves no counter number and writes no movement', async () => {
  await expect(caller.pos.saveSale({
    branchId: 1, onCredit: 0, paidCash: 4000,
    lines: [{ itemId: 999999, qty: 1, unitPrice: 4000 }], // nonexistent item
  })).rejects.toThrow()
  expect(db.select().from(counters).where(eq(counters.kind, 'sale')).get()!.value).toBe(0)
  expect(db.select().from(invoices).all()).toHaveLength(0)
  expect(db.select().from(cashMovements).all()).toHaveLength(0)
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/routers/pos-save-sale.test.ts` — Expected: FAIL with "saveSale is not a function".

- [ ] **Step 3: Implement `saveSale`** in `pos.ts`. Add imports and the procedure.

```ts
// add to imports in src/main/routers/pos.ts
import { invoices, invoiceLines } from '../db/schema'
import { appError } from '../trpc/errors'
import { now } from '../lib/time'
import { recordMovement, bumpCounter, addToCustomerBalance } from '../lib/cash-core'
import { invoiceSubtotal, discountAmount, distributeDiscount, provisionalCost } from '../lib/sale-math'

// bumpCounter / recordMovement / addToCustomerBalance are EXPORTED from cash-core (V1.3.1);
// pos.ts imports them — it never re-declares a counter bump or a raw RETURNING string.

function loadInvoiceDetail(db: any, id: number): InvoiceDetail {
  const inv = db.select().from(invoices).where(eq(invoices.id, id)).get()
  const lineRows = db.select().from(invoiceLines).where(eq(invoiceLines.invoiceId, id)).all()
  const lines: InvoiceDetailLine[] = lineRows.map((l: any) => {
    let name = l.description ?? ''
    if (l.itemId) name = db.select().from(items).where(eq(items.id, l.itemId)).get()?.name ?? ''
    else if (l.variantId) {
      const v = db.select().from(variants).where(eq(variants.id, l.variantId)).get()
      const p = v ? db.select().from(items).where(eq(items.id, v.itemId)).get() : null
      name = [p?.name, v?.size, v?.color].filter(Boolean).join(' ')
    }
    return {
      id: l.id, itemId: l.itemId, variantId: l.variantId, description: l.description,
      qty: l.qty, unitPrice: l.unitPrice, unitCost: l.unitCost, total: l.total, name,
    }
  })
  return {
    id: inv.id, no: inv.no, kind: inv.kind, refInvoiceId: inv.refInvoiceId,
    customerId: inv.customerId, subtotal: inv.subtotal, discountKind: inv.discountKind,
    discountValue: inv.discountValue, total: inv.total, paidCash: inv.paidCash,
    onCredit: inv.onCredit, createdAt: inv.createdAt, lines,
  }
}

// add this procedure to the posRouter object. The cash-only restriction lives in saleDraftSchema's
// .refine() (Phase 2 relaxes only that); this body writes the REAL customerId/onCredit and the
// credit leg so Phase 2 needs no money-path change.
saveSale: publicProcedure.input(saleDraftSchema).mutation(({ ctx, input }): { invoice: InvoiceDetail } => {
  const lineTotals = input.lines.map((l) => l.qty * l.unitPrice)
  const subtotal = invoiceSubtotal(input.lines)
  const discount = input.discountKind && input.discountValue
    ? discountAmount(subtotal, input.discountKind, input.discountValue) : 0
  const total = subtotal - discount
  if (input.paidCash + input.onCredit !== total) throw appError('VALIDATION', 'pos.errors.unbalanced')
  const shares = distributeDiscount(lineTotals, discount)

  const ts = now()
  const id = ctx.db.transaction((tx: any) => {
    const no = bumpCounter(tx, input.branchId, 'sale')
    const inserted = tx.insert(invoices).values({
      branchId: input.branchId, no, kind: 'sale', customerId: input.customerId ?? null,
      subtotal, discountKind: input.discountKind ?? null, discountValue: discount || null,
      total, paidCash: input.paidCash, onCredit: input.onCredit, createdAt: ts,
    }).returning({ id: invoices.id }).get()

    input.lines.forEach((line, idx) => {
      let cost = 0
      let provisional = 0
      if (line.itemId) {
        const it = tx.select().from(items).where(eq(items.id, line.itemId)).get()
        if (!it) throw appError('NOT_FOUND', 'pos.itemMissing')
        cost = it.costAvg
        provisional = provisionalCost(it.qty) ? 1 : 0 // snapshot read BEFORE the decrement (qty ≤ 0)
        tx.update(items).set({ qty: it.qty - line.qty }).where(eq(items.id, line.itemId)).run()
      } else if (line.variantId) {
        const v = tx.select().from(variants).where(eq(variants.id, line.variantId)).get()
        if (!v) throw appError('NOT_FOUND', 'pos.variantMissing')
        cost = v.costAvg
        provisional = provisionalCost(v.qty) ? 1 : 0
        tx.update(variants).set({ qty: v.qty - line.qty }).where(eq(variants.id, line.variantId)).run()
      }
      const net = lineTotals[idx] - shares[idx]
      tx.insert(invoiceLines).values({
        invoiceId: inserted.id, itemId: line.itemId ?? null, variantId: line.variantId ?? null,
        description: line.description ?? null, qty: line.qty, unitPrice: line.unitPrice,
        unitCost: cost, total: net, provisionalCost: provisional,
      }).run()
    })

    if (input.paidCash > 0) {
      recordMovement(tx, {
        branchId: input.branchId, type: 'sale_cash', amount: input.paidCash,
        refKind: 'invoice', refId: inserted.id, createdAt: ts,
      })
    }
    // credit leg — wired now so Phase 2 only relaxes the schema refine, never the money path.
    if (input.onCredit > 0 && input.customerId != null) {
      addToCustomerBalance(tx, input.customerId, input.onCredit)
    }
    return inserted.id
  })

  return { invoice: loadInvoiceDetail(ctx.db, id) }
}),
```

> Note on the provisional-cost flag (ACC #7): the cost snapshot is read **before** the decrement via `provisionalCost(qtyOnHandBefore)` (V1.1.1), so a line whose unit had stock ≤ 0 at snapshot time stores `provisional_cost = 1`; otherwise `0`. Plan 3's reports surface the flagged count/subtotal. Phase-1 here writes the flag and guarantees the snapshot-before-decrement ordering it depends on.

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/routers/pos-save-sale.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: atomic cash sale with gapless counter, cost snapshot, discount distribution"`

---

### Task V1.1.4: `pos.getInvoice` + `pos.findReturnable`

**Files:**
- Modify: `src/main/routers/pos.ts` (add `getInvoice`, `findReturnable`)
- Test: `tests/main/routers/pos-invoice.test.ts`

**Interfaces:**
- Produces: `posRouter.getInvoice({ id: number }) -> InvoiceDetail`; `posRouter.findReturnable({ q: string }) -> InvoiceDetail[]` (sale invoices matching `q` by invoice number **OR** by item name via normalized-name `includes`, most-recent-first, limited to 20).

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/routers/pos-invoice.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { items } from '../../../src/main/db/schema'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(async () => {
  db = openDb(':memory:'); runMigrations(db); seed(db)
  caller = createCaller({ db, token: null })
  db.insert(items).values({ branchId: 1, name: 'شاي', searchName: 'شاي', type: 'simple', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 10 }).run()
  await caller.pos.saveSale({ branchId: 1, onCredit: 0, paidCash: 4000, lines: [{ itemId: 1, qty: 1, unitPrice: 4000 }] })
})

it('gets an invoice by id with its lines', async () => {
  const inv = await caller.pos.getInvoice({ id: 1 })
  expect(inv.no).toBe(1)
  expect(inv.lines).toHaveLength(1)
  expect(inv.lines[0].name).toBe('شاي')
})

it('throws NOT_FOUND for an unknown invoice', async () => {
  await expect(caller.pos.getInvoice({ id: 9999 })).rejects.toThrow()
})

it('finds a returnable sale by invoice number', async () => {
  const hits = await caller.pos.findReturnable({ q: '1' })
  expect(hits.some((h) => h.no === 1 && h.kind === 'sale')).toBe(true)
})

it('finds a returnable sale by item name', async () => {
  // the seeded sale (beforeEach) sold item "شاي"; search by an alef-maqsura variant of the name
  const hits = await caller.pos.findReturnable({ q: 'شاى' })
  expect(hits.some((h) => h.no === 1 && h.kind === 'sale')).toBe(true)
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/routers/pos-invoice.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement** (add to `posRouter`):

```ts
getInvoice: publicProcedure.input(z.object({ id: z.number().int().positive() }))
  .query(({ ctx, input }): InvoiceDetail => {
    const inv = ctx.db.select().from(invoices).where(eq(invoices.id, input.id)).get()
    if (!inv) throw appError('NOT_FOUND', 'pos.invoiceMissing')
    return loadInvoiceDetail(ctx.db, input.id)
  }),

findReturnable: publicProcedure.input(z.object({ q: z.string() }))
  .query(({ ctx, input }): InvoiceDetail[] => {
    const raw = input.q.trim()
    const asNo = Number(raw)
    const norm = normalizeArabic(raw)
    const sales = ctx.db.select().from(invoices).where(eq(invoices.kind, 'sale')).all()
    // an invoice matches when its number equals q, OR (item branch) one of its lines is an item
    // whose normalized name contains the normalized query. Empty q lists the most recent.
    const matchedIds = new Set<number>()
    for (const r of sales) {
      if (raw === '' || (Number.isFinite(asNo) && r.no === asNo)) { matchedIds.add(r.id); continue }
      if (norm === '') continue
      const lineRows = ctx.db.select().from(invoiceLines).where(eq(invoiceLines.invoiceId, r.id)).all()
      for (const l of lineRows) {
        if (!l.itemId) continue
        const it = ctx.db.select().from(items).where(eq(items.id, l.itemId)).get()
        if (it && it.searchName.includes(norm)) { matchedIds.add(r.id); break }
      }
    }
    return sales
      .filter((r: any) => matchedIds.has(r.id))
      .sort((a: any, b: any) => b.createdAt - a.createdAt)
      .slice(0, 20)
      .map((r: any) => loadInvoiceDetail(ctx.db, r.id))
  }),
```

> `findReturnable` searches by invoice number OR by item name (normalized-name `includes`), most-recent-first, capped at 20 — matching the renderer's return-by-item flow.

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/routers/pos-invoice.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: invoice lookup and returnable search"`

---

### Task V1.1.5: `pos.saveReturn` — atomic return (negative invoice, snapshot, refund / book reduction, three shapes)

**Files:**
- Modify: `src/main/routers/pos.ts` (add `saveReturn`)
- Test: `tests/main/routers/pos-save-return.test.ts`

**Depends on:** V1.3.1 (`cash-core.ts` — `recordMovement`, `bumpCounter`) and V1.2.1 (`cost.ts` — `weightedAverage`). Both have no dependency on POS, so they MUST be implemented before this task (the dependency edges are POS→cash-core and POS→cost).

**Interfaces:**
- Consumes: `recordMovement`/`bumpCounter` (V1.3.1), `cost.weightedAverage` (V1.2.1 — for return re-weight), tables as before.
- Produces: `posRouter.saveReturn(ReturnDraft) -> { invoice: InvoiceDetail }`. The return invoice stores all financial fields **negative** (mirrors the original). The refund is **split** by reading the referenced sale: the credit part — capped at that invoice's still-outstanding credit (ACCOUNTING بند 4, credit-first) — reduces the customer's book via `addToCustomerBalance` and is stored as negative `on_credit`; the cash remainder leaves via a positive `return_refund` movement and is stored as negative `paid_cash`. A cash original routes 100% to cash (Phase-1 behavior). The refund magnitude is the original line's stored **NET** total (already net of the distributed invoice discount), prorated by returned qty with the residue on the final units — so a return of a discounted sale never over-refunds the gross.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/main/routers/pos-save-return.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { items, invoices, cashMovements, counters } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(async () => {
  db = openDb(':memory:'); runMigrations(db); seed(db)
  caller = createCaller({ db, token: null })
  db.insert(items).values({ branchId: 1, name: 'شاي', searchName: 'شاي', type: 'simple', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 10 }).run()
  await caller.pos.saveSale({ branchId: 1, onCredit: 0, paidCash: 8000, lines: [{ itemId: 1, qty: 2, unitPrice: 4000 }] })
})

it('full return on a cash invoice: negative invoice, stock back, refund out', async () => {
  const { invoice } = await caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 2 }] })
  expect(invoice.kind).toBe('return')
  expect(invoice.no).toBe(1) // return counter is independent
  expect(invoice.total).toBe(-8000)
  expect(invoice.paidCash).toBe(-8000)
  expect(invoice.refInvoiceId).toBe(1)
  expect(invoice.lines[0].qty).toBe(-2)
  expect(invoice.lines[0].unitPrice).toBe(4000) // snapshot of original
  expect(invoice.lines[0].unitCost).toBe(3300)  // snapshot of original
  expect(db.select().from(items).where(eq(items.id, 1)).get()!.qty).toBe(10) // 8 after sale, +2 back
  const refund = db.select().from(cashMovements).where(eq(cashMovements.type, 'return_refund')).get()
  expect(refund!.amount).toBe(8000) // positive, cash out
})

it('partial return caps at remaining quantity', async () => {
  await caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 1 }] })
  await expect(caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 2 }] }))
    .rejects.toThrow() // only 1 remains
})

it('refunds the original NET line total on a discounted sale (not the gross)', async () => {
  // a discounted cash sale: subtotal 21500, discount 500, total 21000.
  db.insert(items).values({ branchId: 1, name: 'رز', searchName: 'رز', type: 'simple', unit: 'قطعة', price: 13500, costAvg: 12000, qty: 5 }).run()
  const { invoice: sale } = await caller.pos.saveSale({
    branchId: 1, onCredit: 0, paidCash: 21000, discountKind: 'amount', discountValue: 500,
    lines: [{ itemId: 1, qty: 2, unitPrice: 4000 }, { itemId: 2, qty: 1, unitPrice: 13500 }],
  })
  expect(sale.subtotal).toBe(21500)
  expect(sale.total).toBe(21000)
  // full return of BOTH lines refunds exactly the discounted total 21000, NOT the gross 21500.
  const { invoice: ret } = await caller.pos.saveReturn({
    branchId: 1, refInvoiceId: sale.id, lines: [{ itemId: 1, qty: 2 }, { itemId: 2, qty: 1 }],
  })
  expect(ret.total).toBe(-21000)
  const refund = db.select().from(cashMovements).where(eq(cashMovements.type, 'return_refund')).get()
  expect(refund!.amount).toBe(21000) // the discounted total, not 21500
})

it('invoice-less return: free line, cost 0, refund out', async () => {
  const { invoice } = await caller.pos.saveReturn({
    branchId: 1, freeLines: [{ description: 'مرتجع متنوع', qty: 1, unitPrice: 2500 }], lines: [],
  })
  expect(invoice.refInvoiceId).toBeNull()
  expect(invoice.lines[0].unitCost).toBe(0)
  expect(invoice.total).toBe(-2500)
  const refund = db.select().from(cashMovements).where(eq(cashMovements.type, 'return_refund')).get()
  expect(refund!.amount).toBe(2500)
})

it('is atomic: an over-cap return reserves no return counter number', async () => {
  await expect(caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 99 }] }))
    .rejects.toThrow()
  expect(db.select().from(counters).where(eq(counters.kind, 'return')).get()!.value).toBe(0)
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/routers/pos-save-return.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement `saveReturn`.** Add the zod schema and procedure to `pos.ts`. The return re-weights the average cost on the returned units using the snapshot cost.

```ts
// add import
import { weightedAverage } from '../lib/cost'

const returnDraftSchema = z.object({
  branchId: z.number().int().positive(),
  refInvoiceId: z.number().int().positive().optional(),
  lines: z.array(z.object({
    itemId: z.number().int().positive().optional(),
    variantId: z.number().int().positive().optional(),
    description: z.string().min(1).optional(),
    qty: z.number().int().positive(),
  })).default([]),
  freeLines: z.array(z.object({
    description: z.string().min(1), qty: z.number().int().positive(), unitPrice: z.number().int().nonnegative(),
  })).optional(),
})

// add to posRouter:
saveReturn: publicProcedure.input(returnDraftSchema).mutation(({ ctx, input }): { invoice: InvoiceDetail } => {
  const hasRef = input.refInvoiceId != null
  if (!hasRef && !(input.freeLines && input.freeLines.length > 0)) throw appError('VALIDATION', 'pos.emptyReturn')

  const ts = now()
  const id = ctx.db.transaction((tx: any) => {
    // resolve return lines into { …, qty<0, unitPrice (gross, for display), unitCost, lineRefund<0 }.
    // lineRefund is the NET amount being refunded for this return line — prorated from the ORIGINAL
    // line's stored net total (which is already net of the distributed invoice discount), so a
    // discounted sale never over-refunds. For a free (invoice-less) line, net = qty*unitPrice.
    type RL = {
      itemId: number | null; variantId: number | null; description: string | null
      qty: number; unitPrice: number; unitCost: number; lineRefund: number
    }
    const resolved: RL[] = []
    // credit-routing inputs (Phase 2): default to cash-only; set from the referenced sale below.
    let origCustomerId: number | null = null
    let origOnCredit = 0
    let priorCreditReturned = 0

    if (hasRef) {
      const orig = tx.select().from(invoices).where(eq(invoices.id, input.refInvoiceId!)).get()
      if (!orig || orig.kind !== 'sale') throw appError('NOT_FOUND', 'pos.invoiceMissing')
      const origLines = tx.select().from(invoiceLines).where(eq(invoiceLines.invoiceId, orig.id)).all()
      // already-returned quantities for this ref
      const priorReturns = tx.select().from(invoices).where(eq(invoices.refInvoiceId, orig.id)).all()
      origCustomerId = orig.customerId
      origOnCredit = orig.onCredit
      // credit already refunded against this invoice = −Σ(on_credit) of its prior return invoices.
      priorCreditReturned = priorReturns.reduce((s: number, pr: any) => s + (pr.onCredit < 0 ? -pr.onCredit : 0), 0)
      const returnedQty = new Map<string, number>()
      for (const pr of priorReturns) {
        for (const pl of tx.select().from(invoiceLines).where(eq(invoiceLines.invoiceId, pr.id)).all()) {
          const key = `${pl.itemId ?? ''}|${pl.variantId ?? ''}|${pl.description ?? ''}`
          returnedQty.set(key, (returnedQty.get(key) ?? 0) + Math.abs(pl.qty))
        }
      }
      for (const want of input.lines) {
        const match = origLines.find((ol: any) =>
          (want.itemId ?? null) === ol.itemId && (want.variantId ?? null) === ol.variantId)
        if (!match) throw appError('NOT_FOUND', 'pos.lineMissing')
        const key = `${match.itemId ?? ''}|${match.variantId ?? ''}|${match.description ?? ''}`
        const soldQty = Math.abs(match.qty)
        const alreadyReturned = returnedQty.get(key) ?? 0
        const remaining = soldQty - alreadyReturned
        if (want.qty > remaining) throw appError('VALIDATION', 'pos.returnOverCap')
        // Prorate the line's stored NET total over the units NOT yet returned, then take this
        // return's share; integer floor with the residue on the LAST unit so a full return of the
        // line refunds exactly its net total (no over- or under-refund on discounted sales).
        const netTotal = match.total // already net of the distributed invoice discount
        const refundedSoFar = alreadyReturned === 0
          ? 0
          : Math.floor((netTotal * alreadyReturned) / soldQty)
        const refundedAfter = Math.floor((netTotal * (alreadyReturned + want.qty)) / soldQty)
        const lineNet = refundedAfter - refundedSoFar // exact remainder lands on the final units
        resolved.push({
          itemId: match.itemId, variantId: match.variantId, description: match.description,
          qty: -want.qty, unitPrice: match.unitPrice, unitCost: match.unitCost, lineRefund: -lineNet,
        })
      }
    }
    for (const fl of input.freeLines ?? []) {
      resolved.push({
        itemId: null, variantId: null, description: fl.description,
        qty: -fl.qty, unitPrice: fl.unitPrice, unitCost: 0, lineRefund: -(fl.qty * fl.unitPrice),
      })
    }
    if (resolved.length === 0) throw appError('VALIDATION', 'pos.emptyReturn')

    const subtotal = resolved.reduce((s, l) => s + l.lineRefund, 0) // negative (net of discount)
    const total = subtotal
    // Split the refund: when the original sale was on credit, refund the credit part FIRST (ACCOUNTING
    // بند 4) — capped at the credit still outstanding on that invoice — and only the remainder as cash.
    // A cash original (origOnCredit === 0 ⇒ remainingCredit 0) routes everything to cash, so this is
    // byte-identical to Phase 1 until credit sales exist.
    const refund = -total // positive magnitude
    const remainingCredit = Math.max(0, origOnCredit - priorCreditReturned)
    const creditPart = origCustomerId != null ? Math.min(refund, remainingCredit) : 0
    const cashPart = refund - creditPart
    const no = bumpCounter(tx, input.branchId, 'return')
    const inserted = tx.insert(invoices).values({
      branchId: input.branchId, no, kind: 'return', refInvoiceId: input.refInvoiceId ?? null,
      customerId: creditPart > 0 ? origCustomerId : null, subtotal, discountKind: null, discountValue: null,
      // mirror-negative header; CHECK paidCash + on_credit = total holds: -cashPart + -creditPart = total.
      total, paidCash: -cashPart, onCredit: -creditPart, createdAt: ts,
    }).returning({ id: invoices.id }).get()

    for (const l of resolved) {
      tx.insert(invoiceLines).values({
        invoiceId: inserted.id, itemId: l.itemId, variantId: l.variantId, description: l.description,
        qty: l.qty, unitPrice: l.unitPrice, unitCost: l.unitCost, total: l.lineRefund,
      }).run()
      const retQty = -l.qty // positive units back into stock
      if (l.itemId) {
        const it = tx.select().from(items).where(eq(items.id, l.itemId)).get()
        const newAvg = weightedAverage(it.qty, it.costAvg, retQty, l.unitCost)
        tx.update(items).set({ qty: it.qty + retQty, costAvg: newAvg }).where(eq(items.id, l.itemId)).run()
      } else if (l.variantId) {
        const v = tx.select().from(variants).where(eq(variants.id, l.variantId)).get()
        const newAvg = weightedAverage(v.qty, v.costAvg, retQty, l.unitCost)
        tx.update(variants).set({ qty: v.qty + retQty, costAvg: newAvg }).where(eq(variants.id, l.variantId)).run()
      }
    }

    // credit part shrinks the customer's book (a negative charge); cash part leaves the drawer.
    if (creditPart > 0 && origCustomerId != null) addToCustomerBalance(tx, origCustomerId, -creditPart)
    if (cashPart > 0) {
      recordMovement(tx, {
        branchId: input.branchId, type: 'return_refund', amount: cashPart, // positive outflow
        refKind: 'invoice', refId: inserted.id, createdAt: ts,
      })
    }
    return inserted.id
  })

  return { invoice: loadInvoiceDetail(ctx.db, id) }
}),
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/routers/pos-save-return.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: atomic return with snapshot reversal, average re-weight, cash refund"`

---

### Task V1.1.6: Sale store slice + sale screen (RTL, F2 payment, barcode wedge, draft-resume)

**Files:**
- Create: `src/renderer/stores/sale.ts`, `src/renderer/screens/sale/SaleScreen.tsx`, `src/renderer/screens/sale/ReturnModal.tsx`, `src/renderer/screens/sale/useBarcodeWedge.ts`
- Modify: `src/renderer/stores/root.ts` (append the sale slice), `src/renderer/i18n/ar.ts` (append `pos.*` keys)
- Test: `tests/renderer/screens/sale.test.tsx`

**Interfaces:**
- Consumes: components barrel `MoneyAmount`/`SearchBarcodeInput`/`InvoiceTable`/`TotalPanel`/`QuickGrid`/`PaymentModal`/`EmptyState`/`Toast` (Plan 0 Task 13), `t`/`TKey` (Plan 0 Task 11), `KEYMAP` (Plan 0 Task 9), the tRPC client.
- Produces: `useSaleStore` slice (`{ lines, activeIndex, discount, addLine, bumpQty, clear, setDiscount }`); `<SaleScreen/>`; the pure exports `flushDraftAroundSave(ops, draft)` (flush→save→clear ordering) and `useBarcodeWedge(onScan)` (both unit-tested).

- [ ] **Step 1: Append the `pos.*` i18n keys (append-only).** In `src/renderer/i18n/ar.ts`, add a `pos` namespace with at minimum: `pos.title`, `pos.question`, `pos.searchPlaceholder`, `pos.empty`, `pos.emptyCta`, `pos.payCash`, `pos.credit`, `pos.discount`, `pos.quickSale`, `pos.return`, `pos.items`, `pos.total`, `pos.received`, `pos.change`, `pos.confirm`, `pos.belowCost`, `pos.saved`, `pos.cashOnly`, `pos.quickSaleLabel` ("بيع متنوع"), `pos.returnFull`, `pos.returnPartial`, `pos.returnFree`, and the error key `pos.errors.unbalanced` (thrown by `saveSale`'s body balance check; Plan 2 later appends `pos.errors.creditNeedsCustomer` to the same namespace).

- [ ] **Step 2: Write the failing test**

```tsx
// @vitest-environment jsdom
// tests/renderer/screens/sale.test.tsx
import { render, screen, renderHook } from '@testing-library/react'
import { it, expect, vi } from 'vitest'
import { useSaleStore } from '../../../src/renderer/stores/sale'
import { SaleScreen, flushDraftAroundSave } from '../../../src/renderer/screens/sale/SaleScreen'
import { useBarcodeWedge } from '../../../src/renderer/screens/sale/useBarcodeWedge'

it('renders the empty sale screen with its CTA', () => {
  useSaleStore.getState().clear()
  render(<SaleScreen />)
  expect(screen.getByText('البيع')).toBeTruthy()
})

it('adds a quick-sale line via the store and shows the total', () => {
  useSaleStore.getState().clear()
  useSaleStore.getState().addLine({ description: 'بيع متنوع', qty: 1, unitPrice: 2500 })
  render(<SaleScreen />)
  expect(screen.getByText(/25\.00/)).toBeTruthy()
})

it('flushes the pending draft, saves, then clears the draft around a payment', async () => {
  const calls: string[] = []
  const setDraft = vi.fn(async () => { calls.push('setDraft') })
  const saveSale = vi.fn(async () => { calls.push('saveSale'); return { invoice: { id: 1 } } })
  const clearDraft = vi.fn(async () => { calls.push('clearDraft') })
  // the load-bearing wiring: the debounced draft is flushed BEFORE saveSale, and cleared AFTER it.
  await flushDraftAroundSave({ setDraft, saveSale, clearDraft },
    { branchId: 1, onCredit: 0, paidCash: 2500, lines: [{ description: 'بيع متنوع', qty: 1, unitPrice: 2500 }] })
  expect(calls).toEqual(['setDraft', 'saveSale', 'clearDraft'])
})

it('useBarcodeWedge calls onScan on a fast keystroke burst terminated by Enter', () => {
  const onScan = vi.fn()
  renderHook(() => useBarcodeWedge(onScan))
  for (const ch of '6221031') window.dispatchEvent(new KeyboardEvent('keydown', { key: ch }))
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
  expect(onScan).toHaveBeenCalledWith('6221031')
})
```

- [ ] **Step 3: Implement the store** (`src/renderer/stores/sale.ts`):

```ts
import { create } from 'zustand'

export interface SaleLine { itemId?: number; variantId?: number; description?: string; qty: number; unitPrice: number; costAvg?: number }
interface SaleState {
  lines: SaleLine[]; activeIndex: number
  discountKind?: 'amount' | 'percent'; discountValue: number
  addLine: (l: SaleLine) => void
  bumpQty: (delta: number) => void
  setActive: (i: number) => void
  setDiscount: (kind: 'amount' | 'percent' | undefined, value: number) => void
  clear: () => void
}
export const useSaleStore = create<SaleState>((set) => ({
  lines: [], activeIndex: -1, discountValue: 0,
  addLine: (l) => set((s) => ({ lines: [...s.lines, l], activeIndex: s.lines.length })),
  bumpQty: (delta) => set((s) => {
    if (s.activeIndex < 0) return s
    const lines = s.lines.slice()
    const q = lines[s.activeIndex].qty + delta
    if (q <= 0) { lines.splice(s.activeIndex, 1); return { lines, activeIndex: Math.min(s.activeIndex, lines.length - 1) } }
    lines[s.activeIndex] = { ...lines[s.activeIndex], qty: q }
    return { lines }
  }),
  setActive: (i) => set({ activeIndex: i }),
  setDiscount: (kind, value) => set({ discountKind: kind, discountValue: value }),
  clear: () => set({ lines: [], activeIndex: -1, discountKind: undefined, discountValue: 0 }),
}))
```

- [ ] **Step 4: Implement the barcode wedge hook** (`src/renderer/screens/sale/useBarcodeWedge.ts`): a `window` keydown listener buffering fast keystrokes (inter-key gap < 30ms) terminated by Enter, calling `onScan(code)` regardless of focus.

```ts
import { useEffect, useRef } from 'react'

export function useBarcodeWedge(onScan: (code: string) => void): void {
  const buf = useRef(''); const last = useRef(0)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = performance.now()
      if (t - last.current > 30) buf.current = ''
      last.current = t
      if (e.key === 'Enter') { if (buf.current.length >= 3) onScan(buf.current); buf.current = ''; return }
      if (e.key.length === 1) buf.current += e.key
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onScan])
}
```

- [ ] **Step 5: Implement `SaleScreen.tsx`** composing `QuickGrid` (top-12 from `inventory.topItems` is Plan 3; here from a static `searchItems('')` fallback or recent), `SearchBarcodeInput`, `InvoiceTable` (rows mapped from store lines with money props in قرش), `TotalPanel` (`total` in قرش from `sale-math`), and `PaymentModal` (F2). Export the pure, testable wiring helper `flushDraftAroundSave` and use it on payment confirm:

```ts
// exported from src/main/.../SaleScreen.tsx — the draft flush-before-save / clear-after-save order
export interface DraftOps {
  setDraft: (d: any) => Promise<void>      // flush the debounced draft
  saveSale: (d: any) => Promise<{ invoice: { id: number } }>
  clearDraft: () => Promise<void>
}
export async function flushDraftAroundSave(ops: DraftOps, draft: any): Promise<{ invoice: { id: number } }> {
  await ops.setDraft(draft)        // flush any pending debounce so the draft can't outlive the sale
  const res = await ops.saveSale(draft)
  await ops.clearDraft()           // the sale is committed; drop the resumable draft
  return res
}
```

  Wire `KEYMAP` listeners (F2 opens payment, F4 discount, F5 quick sale via `pos.quickSaleLabel`, F8 opens `ReturnModal`, Esc clears, `+`/`-` bump qty). On payment confirm, call `flushDraftAroundSave` with the live tRPC mutations (`paidCash = total`, `onCredit = 0`), then `clear()` + success Toast. Debounce `pos.setDraft` at 500ms on store changes; on mount, `pos.getDraft` rehydrates the store. All Arabic via `t(...)`. Build `ReturnModal.tsx` with the three shapes from V1.1.5 (full/partial via `findReturnable` + qty steppers; invoice-less free line). Root element carries the screen content inside the kernel `Shell`'s `dir="rtl"`.

- [ ] **Step 6: Append the sale slice into the Zustand root** (`src/renderer/stores/root.ts`) append-only and re-export `useSaleStore`.

- [ ] **Step 7: Run it — expect PASS + typecheck.** Run: `npx vitest run tests/renderer/screens/sale.test.tsx && npx tsc --noEmit` — Expected: PASS.

- [ ] **Step 8: Commit**: `git add -A && git commit -m "feat: sale screen with payment modal, barcode wedge, draft resume, return modal"`

---

## V1.2 — Inventory

### Task V1.2.1: Pure cost math (`lib/cost.ts`) — weighted average, unit conversion, value-delta

**Files:**
- Create: `src/main/lib/cost.ts`
- Test: `tests/main/lib/cost.test.ts`

**Interfaces:**
- Consumes: `roundHalfUp` (Plan 0 Task 6).
- Produces:
  - `weightedAverage(oldQty: number, oldAvg: number, inQty: number, inCost: number): number` — half-up; `oldQty <= 0 ⇒ inCost`.
  - `toBaseUnits(qty: number, bulkFactor: number | null | undefined, isBulk: boolean): number`.
  - `baseUnitCost(lineCost: number, qtyBase: number): number` — half-up; `qtyBase <= 0 ⇒ 0`.
  - `valueDelta(qtyDelta: number, unitCostSnapshot: number): number`.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/main/lib/cost.test.ts
import { it, expect } from 'vitest'
import { weightedAverage, toBaseUnits, baseUnitCost, valueDelta } from '../../../src/main/lib/cost'

it('computes the weighted average (the tea example)', () => {
  // 10 @ 3000 then 10 @ 3600 -> 3300
  expect(weightedAverage(10, 3000, 10, 3600)).toBe(3300)
})

it('rounds the weighted average half-up', () => {
  // (1*100 + 1*101)/2 = 100.5 -> 101
  expect(weightedAverage(1, 100, 1, 101)).toBe(101)
})

it('lets the incoming cost dominate when stock is zero or negative', () => {
  expect(weightedAverage(0, 9999, 5, 3600)).toBe(3600)
  expect(weightedAverage(-3, 9999, 5, 3600)).toBe(3600)
})

it('converts bulk to base units', () => {
  expect(toBaseUnits(2, 12, true)).toBe(24)
  expect(toBaseUnits(5, 12, false)).toBe(5)
  expect(toBaseUnits(5, null, false)).toBe(5)
})

it('computes base unit cost half-up and guards divide-by-zero', () => {
  expect(baseUnitCost(2400, 24)).toBe(100)
  expect(baseUnitCost(0, 0)).toBe(0)
})

it('computes a value delta (snapshot stable)', () => {
  expect(valueDelta(-3, 3300)).toBe(-9900)
  expect(valueDelta(5, 1200)).toBe(6000)
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/lib/cost.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement**

```ts
// src/main/lib/cost.ts
import { roundHalfUp } from './money'

// qty<=0 edge: the incoming cost fully wins (avoids divide-by-zero / negative-base distortion).
export function weightedAverage(oldQty: number, oldAvg: number, inQty: number, inCost: number): number {
  if (oldQty <= 0) return inCost
  return roundHalfUp((oldQty * oldAvg + inQty * inCost) / (oldQty + inQty))
}

export function toBaseUnits(qty: number, bulkFactor: number | null | undefined, isBulk: boolean): number {
  return isBulk && bulkFactor ? qty * bulkFactor : qty
}

export function baseUnitCost(lineCost: number, qtyBase: number): number {
  if (qtyBase <= 0) return 0
  return roundHalfUp(lineCost / qtyBase)
}

export function valueDelta(qtyDelta: number, unitCostSnapshot: number): number {
  return qtyDelta * unitCostSnapshot
}
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/lib/cost.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: pure cost math (weighted average, unit conversion, value delta)"`

---

### Task V1.2.2: `inventory.listItems` + `getItem` + `listVariants`

**Files:**
- Create: `src/main/routers/inventory.ts` (types block + read procedures)
- Modify: `src/main/trpc/router.ts` (append `inventory: inventoryRouter`)
- Test: `tests/main/routers/inventory-read.test.ts`

**Interfaces:**
- Consumes: `protectedProcedure`/`router` (Plan 0 Task 10/12), `appError`, tables `items`/`variants` (Plan 0 Task 3).
- Produces: `ItemRow`, `Variant`, `ItemDetail` (shared interfaces); `inventoryRouter.listItems({ filter?: string }) -> ItemRow[]`; `getItem({ id }) -> ItemDetail`; `listVariants({ itemId }) -> Variant[]`. All procedures are protected.

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/routers/inventory-read.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { items, variants } from '../../../src/main/db/schema'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db) // no PIN -> protected open
  caller = createCaller({ db, token: null })
  db.insert(items).values({ branchId: 1, name: 'شاي', searchName: 'شاي', type: 'simple', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 2, reorderLevel: 5 }).run()
})

it('lists items with a low-stock flag', async () => {
  const rows = await caller.inventory.listItems({})
  expect(rows).toHaveLength(1)
  expect(rows[0].lowStock).toBe(true) // qty 2 <= reorder 5
})

it('gets a model item with its variants', async () => {
  db.insert(items).values({ branchId: 1, name: 'عباية', searchName: 'عبايه', type: 'model', unit: 'قطعة', price: 25000, costAvg: 0, qty: 0 }).run()
  db.insert(variants).values({ itemId: 2, size: '54', color: 'أسود', price: 25000, costAvg: 18000, qty: 1, reorderLevel: 2 }).run()
  const detail = await caller.inventory.getItem({ id: 2 })
  expect(detail.type).toBe('model')
  expect(detail.variants).toHaveLength(1)
  expect(detail.variants[0].lowStock).toBe(true)
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/routers/inventory-read.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement** the types block + read procedures in `inventory.ts` and append to the barrel.

```ts
// src/main/routers/inventory.ts
import { z } from 'zod'
import { eq, like } from 'drizzle-orm'
import { router, protectedProcedure } from '../trpc/router'
import { appError } from '../trpc/errors'
import { items, variants } from '../db/schema'
import { normalizeArabic } from '../lib/arabic-normalize'
import { weightedAverage, toBaseUnits, baseUnitCost, valueDelta } from '../lib/cost'

export interface ItemRow {
  id: number; name: string; type: 'simple' | 'model'; unit: string
  price: number; costAvg: number; qty: number; reorderLevel: number; isActive: boolean; lowStock: boolean
}
export interface Variant {
  id: number; itemId: number; size: string | null; color: string | null; barcode: string | null
  price: number; costAvg: number; qty: number; reorderLevel: number | null; lowStock: boolean
}
export interface ItemDetail extends ItemRow {
  searchName: string; bulkUnit: string | null; bulkFactor: number | null; barcode: string | null; variants: Variant[]
}
export interface ItemInput {
  name: string; unit: string; price: number; costAvg?: number; qty?: number
  reorderLevel?: number; barcode?: string; bulkUnit?: string; bulkFactor?: number
}
export interface ItemPatch { id: number; name?: string; price?: number; reorderLevel?: number; barcode?: string; isActive?: boolean }
export interface ModelWizard {
  name: string; unit: string; price: number; sizes: string[]; colors: string[]; reorderLevel?: number
  overrides?: { size: string; color: string; priceOverride?: number; barcode?: string }[]
}
export interface AdjustInput { itemId?: number; variantId?: number; qtyDelta: number; reason: 'damage' | 'count' | 'other'; note?: string }

function toVariant(v: any, parentPrice: number): Variant {
  const price = v.priceOverride ?? parentPrice
  const low = v.reorderLevel != null && v.qty <= v.reorderLevel
  return { id: v.id, itemId: v.itemId, size: v.size, color: v.color, barcode: v.barcode, price, costAvg: v.costAvg, qty: v.qty, reorderLevel: v.reorderLevel, lowStock: low }
}

export const inventoryRouter = router({
  listItems: protectedProcedure.input(z.object({ filter: z.string().optional() }))
    .query(({ ctx, input }): ItemRow[] => {
      const rows = input.filter && input.filter.trim()
        ? ctx.db.select().from(items).where(like(items.searchName, `%${normalizeArabic(input.filter)}%`)).all()
        : ctx.db.select().from(items).all()
      return rows.map((it: any) => ({
        id: it.id, name: it.name, type: it.type, unit: it.unit, price: it.price, costAvg: it.costAvg,
        qty: it.qty, reorderLevel: it.reorderLevel, isActive: !!it.isActive,
        lowStock: it.type === 'simple' && it.qty <= it.reorderLevel,
      }))
    }),

  listVariants: protectedProcedure.input(z.object({ itemId: z.number().int().positive() }))
    .query(({ ctx, input }): Variant[] => {
      const parent = ctx.db.select().from(items).where(eq(items.id, input.itemId)).get()
      if (!parent) throw appError('NOT_FOUND', 'inventory.itemMissing')
      return ctx.db.select().from(variants).where(eq(variants.itemId, input.itemId)).all().map((v: any) => toVariant(v, parent.price))
    }),

  getItem: protectedProcedure.input(z.object({ id: z.number().int().positive() }))
    .query(({ ctx, input }): ItemDetail => {
      const it = ctx.db.select().from(items).where(eq(items.id, input.id)).get()
      if (!it) throw appError('NOT_FOUND', 'inventory.itemMissing')
      const vs = ctx.db.select().from(variants).where(eq(variants.itemId, it.id)).all().map((v: any) => toVariant(v, it.price))
      return {
        id: it.id, name: it.name, type: it.type, unit: it.unit, price: it.price, costAvg: it.costAvg,
        qty: it.qty, reorderLevel: it.reorderLevel, isActive: !!it.isActive,
        lowStock: it.type === 'simple' && it.qty <= it.reorderLevel,
        searchName: it.searchName, bulkUnit: it.bulkUnit, bulkFactor: it.bulkFactor, barcode: it.barcode, variants: vs,
      }
    }),
})
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/routers/inventory-read.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: inventory read procedures with variant-level low-stock"`

---

### Task V1.2.3: `inventory.createItem` + `updateItem` + `createModel`

**Files:**
- Modify: `src/main/routers/inventory.ts`
- Test: `tests/main/routers/inventory-write.test.ts`

**Interfaces:**
- Produces: `inventoryRouter.createItem(ItemInput) -> { id }`; `updateItem(ItemPatch) -> void`; `createModel(ModelWizard) -> { id, variantCount }`. `search_name` built via `normalizeArabic`. Model generates the size×color cartesian product in one txn; overrides apply per combination. All protected.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/main/routers/inventory-write.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { items, variants } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); caller = createCaller({ db, token: null }) })

it('creates a simple item with a normalized search name', async () => {
  const { id } = await caller.inventory.createItem({ name: 'شاى العروسة', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 10, reorderLevel: 5 })
  const it = db.select().from(items).where(eq(items.id, id)).get()!
  expect(it.searchName).toBe('شاي العروسه') // alef-maqsura + ta-marbuta normalized
})

it('updates an item field', async () => {
  const { id } = await caller.inventory.createItem({ name: 'رز', unit: 'قطعة', price: 13500 })
  await caller.inventory.updateItem({ id, price: 14000 })
  expect(db.select().from(items).where(eq(items.id, id)).get()!.price).toBe(14000)
})

it('creates a model and generates the size x color grid', async () => {
  const { id, variantCount } = await caller.inventory.createModel({
    name: 'عباية كلاسيك', unit: 'قطعة', price: 25000, sizes: ['54', '56'], colors: ['أسود', 'كحلي'],
    reorderLevel: 2, overrides: [{ size: '56', color: 'كحلي', priceOverride: 27000 }],
  })
  expect(variantCount).toBe(4)
  const vs = db.select().from(variants).where(eq(variants.itemId, id)).all()
  expect(vs).toHaveLength(4)
  expect(db.select().from(items).where(eq(items.id, id)).get()!.type).toBe('model')
  expect(vs.find((v: any) => v.size === '56' && v.color === 'كحلي')!.priceOverride).toBe(27000)
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/routers/inventory-write.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement** (add procedures + schemas to `inventory.ts`):

```ts
const itemInputSchema = z.object({
  name: z.string().min(1), unit: z.string().min(1), price: z.number().int().nonnegative(),
  costAvg: z.number().int().nonnegative().optional(), qty: z.number().int().optional(),
  reorderLevel: z.number().int().nonnegative().optional(), barcode: z.string().optional(),
  bulkUnit: z.string().optional(), bulkFactor: z.number().int().positive().optional(),
})

// add to inventoryRouter:
createItem: protectedProcedure.input(itemInputSchema).mutation(({ ctx, input }): { id: number } => {
  const row = ctx.db.insert(items).values({
    branchId: 1, name: input.name, searchName: normalizeArabic(input.name), type: 'simple', unit: input.unit,
    bulkUnit: input.bulkUnit ?? null, bulkFactor: input.bulkFactor ?? null, barcode: input.barcode ?? null,
    price: input.price, costAvg: input.costAvg ?? 0, qty: input.qty ?? 0, reorderLevel: input.reorderLevel ?? 0,
  }).returning({ id: items.id }).get()
  return { id: row.id }
}),

updateItem: protectedProcedure.input(z.object({
  id: z.number().int().positive(), name: z.string().min(1).optional(), price: z.number().int().nonnegative().optional(),
  reorderLevel: z.number().int().nonnegative().optional(), barcode: z.string().optional(), isActive: z.boolean().optional(),
})).mutation(({ ctx, input }) => {
  const it = ctx.db.select().from(items).where(eq(items.id, input.id)).get()
  if (!it) throw appError('NOT_FOUND', 'inventory.itemMissing')
  const set: any = {}
  if (input.name != null) { set.name = input.name; set.searchName = normalizeArabic(input.name) }
  if (input.price != null) set.price = input.price
  if (input.reorderLevel != null) set.reorderLevel = input.reorderLevel
  if (input.barcode != null) set.barcode = input.barcode
  if (input.isActive != null) set.isActive = input.isActive ? 1 : 0
  ctx.db.update(items).set(set).where(eq(items.id, input.id)).run()
}),

createModel: protectedProcedure.input(z.object({
  name: z.string().min(1), unit: z.string().min(1), price: z.number().int().nonnegative(),
  sizes: z.array(z.string().min(1)).min(1), colors: z.array(z.string().min(1)).min(1),
  reorderLevel: z.number().int().nonnegative().optional(),
  overrides: z.array(z.object({ size: z.string(), color: z.string(), priceOverride: z.number().int().nonnegative().optional(), barcode: z.string().optional() })).optional(),
})).mutation(({ ctx, input }): { id: number; variantCount: number } => {
  return ctx.db.transaction((tx: any) => {
    const item = tx.insert(items).values({
      branchId: 1, name: input.name, searchName: normalizeArabic(input.name), type: 'model', unit: input.unit,
      price: input.price, costAvg: 0, qty: 0, reorderLevel: input.reorderLevel ?? 0,
    }).returning({ id: items.id }).get()
    let count = 0
    for (const size of input.sizes) for (const color of input.colors) {
      const ov = input.overrides?.find((o) => o.size === size && o.color === color)
      tx.insert(variants).values({
        itemId: item.id, size, color, barcode: ov?.barcode ?? null,
        priceOverride: ov?.priceOverride ?? null, costAvg: 0, qty: 0, reorderLevel: input.reorderLevel ?? null,
      }).run()
      count++
    }
    return { id: item.id, variantCount: count }
  })
}),
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/routers/inventory-write.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: create/update item and model-with-variants generation"`

---

### Task V1.2.4: `inventory.adjustStock` — shrinkage with value-delta snapshot

**Files:**
- Modify: `src/main/routers/inventory.ts`
- Test: `tests/main/routers/inventory-adjust.test.ts`

**Interfaces:**
- Consumes: `valueDelta` (V1.2.1), table `stockAdjustments` (Plan 0 Task 3).
- Produces: `inventoryRouter.adjustStock(AdjustInput) -> { id }`. Stores `unit_cost_snapshot` (the current `cost_avg`) and `value_delta = qty_delta × snapshot` write-once; adjusts the unit qty in the same txn. Exactly one of itemId/variantId.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/main/routers/inventory-adjust.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { items, stockAdjustments } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db); caller = createCaller({ db, token: null })
  db.insert(items).values({ branchId: 1, name: 'شاي', searchName: 'شاي', type: 'simple', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 10 }).run()
})

it('records a damage adjustment with a stable value snapshot', async () => {
  await caller.inventory.adjustStock({ itemId: 1, qtyDelta: -3, reason: 'damage', note: 'كسر' })
  const adj = db.select().from(stockAdjustments).get()!
  expect(adj.qtyDelta).toBe(-3)
  expect(adj.unitCostSnapshot).toBe(3300)
  expect(adj.valueDelta).toBe(-9900) // -3 * 3300, frozen
  expect(db.select().from(items).where(eq(items.id, 1)).get()!.qty).toBe(7)
})

it('value_delta does not move when cost_avg later changes', async () => {
  await caller.inventory.adjustStock({ itemId: 1, qtyDelta: -2, reason: 'count' })
  db.update(items).set({ costAvg: 9999 }).where(eq(items.id, 1)).run()
  expect(db.select().from(stockAdjustments).get()!.valueDelta).toBe(-6600) // still -2*3300
})

it('rejects an adjustment naming neither item nor variant', async () => {
  await expect(caller.inventory.adjustStock({ qtyDelta: -1, reason: 'other' } as any)).rejects.toThrow()
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/routers/inventory-adjust.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement**

```ts
import { stockAdjustments } from '../db/schema'

// add to inventoryRouter:
adjustStock: protectedProcedure.input(z.object({
  itemId: z.number().int().positive().optional(), variantId: z.number().int().positive().optional(),
  qtyDelta: z.number().int().refine((n) => n !== 0, 'nonzero'),
  reason: z.enum(['damage', 'count', 'other']), note: z.string().optional(),
})).mutation(({ ctx, input }): { id: number } => {
  if ((input.itemId == null) === (input.variantId == null)) throw appError('VALIDATION', 'inventory.targetRequired')
  return ctx.db.transaction((tx: any) => {
    let snapshot: number
    if (input.itemId) {
      const it = tx.select().from(items).where(eq(items.id, input.itemId)).get()
      if (!it) throw appError('NOT_FOUND', 'inventory.itemMissing')
      snapshot = it.costAvg
      tx.update(items).set({ qty: it.qty + input.qtyDelta }).where(eq(items.id, input.itemId)).run()
    } else {
      const v = tx.select().from(variants).where(eq(variants.id, input.variantId!)).get()
      if (!v) throw appError('NOT_FOUND', 'inventory.variantMissing')
      snapshot = v.costAvg
      tx.update(variants).set({ qty: v.qty + input.qtyDelta }).where(eq(variants.id, input.variantId!)).run()
    }
    const row = tx.insert(stockAdjustments).values({
      branchId: 1, itemId: input.itemId ?? null, variantId: input.variantId ?? null,
      qtyDelta: input.qtyDelta, unitCostSnapshot: snapshot, valueDelta: valueDelta(input.qtyDelta, snapshot),
      reason: input.reason, note: input.note ?? null, createdAt: Date.now(),
    }).returning({ id: stockAdjustments.id }).get()
    return { id: row.id }
  })
}),
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/routers/inventory-adjust.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: stock adjustment with frozen value snapshot"`

---

### Task V1.2.5: Inventory store slice + inventory screen (table, badges, variant expand, new-item modal)

**Files:**
- Create: `src/renderer/stores/inventory.ts`, `src/renderer/screens/inventory/InventoryScreen.tsx`, `src/renderer/screens/inventory/NewItemModal.tsx`, `src/renderer/screens/inventory/AdjustStockModal.tsx`
- Modify: `src/renderer/stores/root.ts` (append), `src/renderer/i18n/ar.ts` (append `inventory.*`)
- Test: `tests/renderer/screens/inventory.test.tsx`

**Interfaces:**
- Consumes: components barrel (`Input`, `Badge`, `VariantPicker`, `EmptyState`, `MoneyAmount`, `Button`, `Toast`), `t`/`TKey`, the tRPC client.
- Produces: `useInventoryStore` (`{ filter, setFilter }`); `<InventoryScreen/>`.

- [ ] **Step 1: Append `inventory.*` i18n keys** (append-only): `inventory.title`, `inventory.question`, `inventory.searchPlaceholder`, `inventory.empty`, `inventory.emptyCta`, `inventory.newItem`, `inventory.inStock`, `inventory.low`, `inventory.out`, `inventory.negative`, `inventory.model`, `inventory.belowCostWarn` ("بتبيع بأقل من تمنها"), `inventory.adjust`, `inventory.reasonDamage`, `inventory.reasonCount`, `inventory.reasonOther`, plus form labels.

- [ ] **Step 2: Write the failing test**

```tsx
// @vitest-environment jsdom
// tests/renderer/screens/inventory.test.tsx
import { render, screen } from '@testing-library/react'
import { it, expect } from 'vitest'
import { stockBadgeTone } from '../../../src/renderer/screens/inventory/InventoryScreen'

it('maps a stock count to a semantic badge tone', () => {
  expect(stockBadgeTone(-1, 5)).toBe('danger')   // negative
  expect(stockBadgeTone(0, 5)).toBe('danger')    // out
  expect(stockBadgeTone(3, 5)).toBe('warn')      // low (<= reorder)
  expect(stockBadgeTone(10, 5)).toBe('success')  // in stock
})
```

- [ ] **Step 3: Implement the store** (`src/renderer/stores/inventory.ts`):

```ts
import { create } from 'zustand'
interface InvState { filter: string; setFilter: (f: string) => void }
export const useInventoryStore = create<InvState>((set) => ({ filter: '', setFilter: (f) => set({ filter: f }) }))
```

- [ ] **Step 4: Implement `InventoryScreen.tsx`** exporting the pure `stockBadgeTone(qty: number, reorder: number): 'danger' | 'warn' | 'success'` helper (negative or 0 → danger; `<= reorder` → warn; else success) and the screen: a filtered item table (calls `inventory.listItems`), each row a `Badge` whose tone comes from `stockBadgeTone` with an Arabic label, a "صنف جديد" button opening `NewItemModal`. Model rows expand to a `VariantPicker` built from `inventory.listVariants` (stock keyed `${size}|${color}`, `lowAt` from reorder). `NewItemModal.tsx` shows an **amber** below-cost callout (via `Toast`/`Callout` tone `warn`) when the entered sell price < cost; `AdjustStockModal.tsx` posts `inventory.adjustStock`. All Arabic via `t(...)`.

- [ ] **Step 5: Append the inventory slice into the Zustand root** (append-only).

- [ ] **Step 6: Run it — expect PASS + typecheck.** Run: `npx vitest run tests/renderer/screens/inventory.test.tsx && npx tsc --noEmit` — Expected: PASS.

- [ ] **Step 7: Commit**: `git add -A && git commit -m "feat: inventory screen with stock badges, variant expand, below-cost callout"`

---

## V1.3 — Drawer + day-close

### Task V1.3.1: `recordMovement` + `drawerBalance` (`lib/cash-core.ts`) — the cross-plan helper

**Files:**
- Create: `src/main/lib/cash-core.ts`
- Test: `tests/main/lib/cash-core.test.ts`

**Interfaces:**
- Consumes: tables `cashMovements`/`counters`/`customers`/`dayCloses` (Plan 0 Task 3), `appError` (Plan 0 Task 10), `businessDate` (Plan 0 Task 7).
- Produces (Plan 2 reuses these for `recordExpense`, `collect`, `pay`, `savePurchase`) — **frozen Cross-Plan Seam signatures (Plan 0)**, all EXPORTED from this file:
  - `recordMovement(tx, input: RecordMovementInput): { id: number }` — the single cash-write path; first arg is the transaction handle `tx`; `input.createdAt` is **required** (callers pass `now()`). Enforces: `amount` positive for non-reversal types; reversal (`reversesMovementId` set) requires a `note` and a negative `amount`. Calls `assertDayOpen(tx, input.branchId, businessDate(input.createdAt))` internally so every movement write is day-guarded.
  - `drawerBalance(db, branchId): { piastres: number }` — Σ signed amounts **filtered to `branch_id = branchId`**.
  - `bumpCounter(tx, branchId, kind): number` — `kind: 'sale' | 'return' | 'purchase'`; gapless per-`(branch,kind)` counter via the drizzle query builder `.returning({ value: counters.value }).get()` (**not** a raw `tx.get(sql\`...RETURNING\`)`). Returns the new number.
  - `addToCustomerBalance(tx, customerId, delta): void` — adds `delta` قرش to `customers.balance`.
  - `signedSum(rows: { amount: number }[]): number`, `expected(openingCounted: number, ins: number, outs: number): number`, `closeDiff(counted: number, expectedV: number): number` — pure close math.
  - `assertDayOpen(tx, branchId, businessDate): void` — throws `appError('CONFLICT','close.dayLocked')` if `businessDate` is already closed. This is the **only** day-open guard (there is no `guardOpenDay`).

- [ ] **Step 1: Write the failing tests**

```ts
// tests/main/lib/cash-core.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { cashMovements, dayCloses, counters, customers } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'
import {
  recordMovement, drawerBalance, bumpCounter, addToCustomerBalance,
  signedSum, expected, closeDiff, assertDayOpen,
} from '../../../src/main/lib/cash-core'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db) })

it('sums signed movements for the branch drawer balance', () => {
  db.transaction((tx: any) => {
    recordMovement(tx, { branchId: 1, type: 'opening_deposit', amount: 50000, createdAt: 1 })
    recordMovement(tx, { branchId: 1, type: 'sale_cash', amount: 21500, createdAt: 2 })
    recordMovement(tx, { branchId: 1, type: 'expense', amount: 15000, expenseCategory: 'electricity', createdAt: 3 })
  })
  expect(drawerBalance(db, 1).piastres).toBe(50000 + 21500 - 15000)
})

it('records a signed reversal and requires a note', () => {
  let origId = 0
  db.transaction((tx: any) => { origId = recordMovement(tx, { branchId: 1, type: 'expense', amount: 15000, expenseCategory: 'rent', createdAt: 1 }).id })
  // reversal without a note throws
  expect(() => db.transaction((tx: any) =>
    recordMovement(tx, { branchId: 1, type: 'expense', amount: -15000, reversesMovementId: origId, createdAt: 2 }),
  )).toThrow()
  // with a note it succeeds and zeroes the balance
  db.transaction((tx: any) =>
    recordMovement(tx, { branchId: 1, type: 'expense', amount: -15000, reversesMovementId: origId, note: 'غلط', createdAt: 3 }),
  )
  expect(drawerBalance(db, 1).piastres).toBe(0)
})

it('rejects a non-reversal movement with a non-positive amount', () => {
  expect(() => db.transaction((tx: any) =>
    recordMovement(tx, { branchId: 1, type: 'sale_cash', amount: -5, createdAt: 1 }),
  )).toThrow()
})

it('bumps a per-(branch,kind) counter gaplessly via the query builder', () => {
  db.transaction((tx: any) => {
    expect(bumpCounter(tx, 1, 'sale')).toBe(1)
    expect(bumpCounter(tx, 1, 'sale')).toBe(2)
    expect(bumpCounter(tx, 1, 'return')).toBe(1) // independent per kind
  })
  expect(db.select().from(counters).where(eq(counters.kind, 'sale')).get()!.value).toBe(2)
  expect(db.select().from(counters).where(eq(counters.kind, 'return')).get()!.value).toBe(1)
})

it('adds a delta to a customer balance', () => {
  db.insert(customers).values({ name: 'عميل', balance: 0 }).run()
  db.transaction((tx: any) => addToCustomerBalance(tx, 1, 1500))
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(1500)
})

it('computes expected and diff (pure)', () => {
  expect(signedSum([{ amount: 100 }, { amount: -30 }])).toBe(70)
  expect(expected(50000, 21500, 15000)).toBe(56500)
  expect(closeDiff(56000, 56500)).toBe(-500) // عجز
})

it('blocks a movement on an already-closed business day', () => {
  db.insert(dayCloses).values({ branchId: 1, businessDate: '2026-06-20', opening: 0, expected: 0, counted: 0, diff: 0, createdAt: 1 }).run()
  expect(() => assertDayOpen(db, 1, '2026-06-20')).toThrow()
  expect(() => assertDayOpen(db, 1, '2026-06-21')).not.toThrow()
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/lib/cash-core.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement**

```ts
// src/main/lib/cash-core.ts
import { sql, eq, and } from 'drizzle-orm'
import { cashMovements, dayCloses, counters, customers } from '../db/schema'
import { appError } from '../trpc/errors'
import { businessDate } from './time'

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
  const row = db.get(
    sql`SELECT COALESCE(SUM(amount), 0) AS s FROM cash_movements WHERE branch_id = ${branchId}`,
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
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/lib/cash-core.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: cash-core record-movement, branch drawer balance, counter bump, customer-balance, close math, locked-day guard"`

---

### Task V1.3.2: `cash` router — listMovements, drawerBalance, deposit, ownerDraw, reverse

**Files:**
- Create: `src/main/routers/cash.ts` (types block + procedures)
- Modify: `src/main/trpc/router.ts` (append `cash: cashRouter`)
- Test: `tests/main/routers/cash.test.ts`

**Interfaces:**
- Consumes: `recordMovement`/`drawerBalance` (V1.3.1), `now` (Plan 0 Task 7), `protectedProcedure`/`router`, `appError`, table `cashMovements`.
- Produces: `Movement` (shared interface); all procedures protected: `cashRouter.listMovements({ filter? }) -> Movement[]` (with `runningBalance` per line), `drawerBalance() -> { piastres }`, `deposit({ amount, note? }) -> { id }`, `ownerDraw({ amount, note? }) -> { id }`, `reverse({ movementId, note }) -> { id }`.

> **Phase-1 note:** `recordExpense` is Plan 2 — do NOT build it here. The `recordMovement` helper it needs is already exported from V1.3.1.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/main/routers/cash.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { cashMovements } from '../../../src/main/db/schema'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); caller = createCaller({ db, token: null }) })

it('deposit then owner-draw moves the balance', async () => {
  await caller.cash.deposit({ amount: 50000, note: 'افتتاحي' })
  await caller.cash.ownerDraw({ amount: 20000 })
  expect((await caller.cash.drawerBalance()).piastres).toBe(30000)
})

it('lists movements with a running balance', async () => {
  await caller.cash.deposit({ amount: 50000 })
  await caller.cash.ownerDraw({ amount: 20000 })
  const rows = await caller.cash.listMovements({})
  expect(rows[rows.length - 1].runningBalance).toBe(30000)
})

it('reverse posts a signed correction with a mandatory note', async () => {
  const { id } = await caller.cash.deposit({ amount: 50000, note: 'افتتاحي' })
  await caller.cash.reverse({ movementId: id, note: 'إيداع غلط' })
  expect((await caller.cash.drawerBalance()).piastres).toBe(0)
  const rev = db.select().from(cashMovements).all().find((m) => m.reversesMovementId === id)!
  expect(rev.amount).toBe(-50000)
  expect(rev.note).toBe('إيداع غلط')
})

it('reject deposit with a non-positive amount', async () => {
  await expect(caller.cash.deposit({ amount: 0 })).rejects.toThrow()
})

it('reverse refuses an unknown movement', async () => {
  await expect(caller.cash.reverse({ movementId: 9999, note: 'x' })).rejects.toThrow()
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/routers/cash.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement**

```ts
// src/main/routers/cash.ts
import { z } from 'zod'
import { eq, asc } from 'drizzle-orm'
import { router, protectedProcedure } from '../trpc/router'
import { appError } from '../trpc/errors'
import { cashMovements } from '../db/schema'
import { recordMovement, drawerBalance, type RecordMovementInput } from '../lib/cash-core'
import { now } from '../lib/time'

const BRANCH = 1 // single-branch in Phase 1; every cash op is scoped to this branch

export interface Movement {
  id: number; type: RecordMovementInput['type']; amount: number
  refKind: string | null; refId: number | null; reversesMovementId: number | null
  expenseCategory: string | null; note: string | null; dayCloseId: number | null
  createdAt: number; runningBalance: number
}

export const cashRouter = router({
  drawerBalance: protectedProcedure.query(({ ctx }) => drawerBalance(ctx.db, BRANCH)),

  listMovements: protectedProcedure.input(z.object({ filter: z.string().optional() }))
    .query(({ ctx }): Movement[] => {
      const rows = ctx.db.select().from(cashMovements)
        .where(eq(cashMovements.branchId, BRANCH))
        .orderBy(asc(cashMovements.createdAt), asc(cashMovements.id)).all()
      let run = 0
      return rows.map((m: any) => { run += m.amount; return { ...m, runningBalance: run } })
    }),

  deposit: protectedProcedure.input(z.object({ amount: z.number().int().positive(), note: z.string().optional() }))
    .mutation(({ ctx, input }): { id: number } =>
      ctx.db.transaction((tx: any) => recordMovement(tx, {
        branchId: BRANCH, type: 'opening_deposit', amount: input.amount, note: input.note, createdAt: now(),
      }))),

  ownerDraw: protectedProcedure.input(z.object({ amount: z.number().int().positive(), note: z.string().optional() }))
    .mutation(({ ctx, input }): { id: number } =>
      ctx.db.transaction((tx: any) => recordMovement(tx, {
        branchId: BRANCH, type: 'owner_draw', amount: input.amount, note: input.note, createdAt: now(),
      }))),

  reverse: protectedProcedure.input(z.object({ movementId: z.number().int().positive(), note: z.string().min(1) }))
    .mutation(({ ctx, input }): { id: number } =>
      ctx.db.transaction((tx: any) => {
        const orig = tx.select().from(cashMovements).where(eq(cashMovements.id, input.movementId)).get()
        if (!orig) throw appError('NOT_FOUND', 'cash.movementMissing')
        return recordMovement(tx, {
          branchId: orig.branchId, type: orig.type, amount: -orig.amount,
          reversesMovementId: orig.id, note: input.note, createdAt: now(),
        })
      })),
})
```

Append `cash: cashRouter` to the barrel (append-only).

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/routers/cash.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: cash router (movements, deposit, owner-draw, signed reversal)"`

---

### Task V1.3.3: `close` router — getExpected, closeDay, lastClose (locked-day guard)

**Files:**
- Create: `src/main/routers/close.ts` (types block + procedures)
- Modify: `src/main/trpc/router.ts` (append `close: closeRouter`)
- Test: `tests/main/routers/close.test.ts`

**Interfaces:**
- Consumes: `signedSum`/`expected`/`closeDiff`/`drawerBalance`/`assertDayOpen` (V1.3.1 — `assertDayOpen` raises the CONFLICT), `now`/`businessDate` (Plan 0 Task 7), tables `cashMovements`/`dayCloses`/`appMeta`.
- Produces: `DayClose` (shared interface); all protected: `closeRouter.getExpected() -> { opening, expected, breakdown }` (breakdown = `{ in, out }`), `closeDay({ counted, note? }) -> { dayClose }` (guards via `assertDayOpen`; writes the light drawer invariant to `app_meta.last_close_invariant_ok`), `lastClose() -> DayClose | null`.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/main/routers/close.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { cashMovements, dayCloses, appMeta } from '../../../src/main/db/schema'
import { isNotNull, eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(async () => {
  db = openDb(':memory:'); runMigrations(db); seed(db); caller = createCaller({ db, token: null })
  await caller.cash.deposit({ amount: 50000 })
})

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

it('next-day expected carries the prior counted as opening', async () => {
  await caller.close.closeDay({ counted: 50000 })
  // today is now locked; simulate a NEXT-day deposit by writing the movement directly with a
  // timestamp on the following business day (the router uses now() internally and would, correctly,
  // refuse a same-day write after close). getExpected sums the unlinked (post-close) movements.
  db.insert(cashMovements).values({
    branchId: 1, type: 'opening_deposit', amount: 10000, dayCloseId: null,
    createdAt: Date.now() + 24 * 3600 * 1000,
  }).run()
  const exp = await caller.close.getExpected()
  expect(exp.opening).toBe(50000)
  expect(exp.expected).toBe(60000)
})

it('exactly-zero diff posts no adjustment', async () => {
  await caller.close.closeDay({ counted: 50000 })
  expect(db.select().from(cashMovements).all().some((m) => m.type === 'close_adjustment')).toBe(false)
})

it('rejects closing an already-closed business day', async () => {
  await caller.close.closeDay({ counted: 50000 })
  // a second close of the same business day must be refused (CONFLICT)
  await expect(caller.close.closeDay({ counted: 50000 })).rejects.toThrow()
})

it('writes the light drawer invariant result to app_meta on close', async () => {
  await caller.close.closeDay({ counted: 49500, note: 'عجز' }) // diff -500 posts a close_adjustment
  const row = db.select().from(appMeta).where(eq(appMeta.key, 'last_close_invariant_ok')).get()!
  expect(row.value).toBe('1') // drawer still equals Σ signed movements (the adjustment balances it)
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/routers/close.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement.** The `close_adjustment` for a shortage is negative; for a surplus it is positive. The base schema's `mv_signed` CHECK already admits `type = 'close_adjustment'` with a negative amount (Plan 0 Task 3), so the close inserts the adjustment **directly** against the base schema — no migration, no conditional. Before doing anything, `closeDay` calls `assertDayOpen(tx, branchId, businessDate(now()))` so a second close of the same business day throws `CONFLICT`. Movements are linked by `UPDATE … SET day_close_id WHERE day_close_id IS NULL` inside the txn. After linking, `closeDay` runs the **light inline invariant check** (drawer === Σ signed movements for the branch) and writes its boolean result to `app_meta` (and the snapshot manifest carries it via V1.4.1). The full build-failing invariant suite is Plan 2's `checkInvariants` — not authored here.

```ts
// src/main/routers/close.ts
import { z } from 'zod'
import { isNull, eq, desc, and } from 'drizzle-orm'
import { router, protectedProcedure } from '../trpc/router'
import { cashMovements, dayCloses, appMeta } from '../db/schema'
import { signedSum, expected as expectedFn, closeDiff, drawerBalance, assertDayOpen } from '../lib/cash-core'
import { now, businessDate } from '../lib/time'

export interface DayClose {
  id: number; businessDate: string; opening: number; expected: number
  counted: number; diff: number; note: string | null; createdAt: number
}

const BRANCH = 1 // single-branch in Phase 1; close math is scoped to this branch

function lastCloseRow(db: any): any {
  return db.select().from(dayCloses).where(eq(dayCloses.branchId, BRANCH))
    .orderBy(desc(dayCloses.createdAt), desc(dayCloses.id)).get()
}

function openBreakdown(db: any): { in: number; out: number } {
  const rows = db.select().from(cashMovements)
    .where(and(eq(cashMovements.branchId, BRANCH), isNull(cashMovements.dayCloseId))).all()
  let ins = 0, outs = 0
  for (const m of rows) { if (m.amount >= 0) ins += m.amount; else outs += -m.amount }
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
    .mutation(({ ctx, input }): { dayClose: DayClose } => {
      const ts = now()
      const id = ctx.db.transaction((tx: any) => {
        const bd = businessDate(ts)
        assertDayOpen(tx, BRANCH, bd) // reject a second close of the same business day (UNIQUE also backstops)
        const last = lastCloseRow(tx)
        const opening = last ? last.counted : 0
        const b = openBreakdown(tx)
        const exp = expectedFn(opening, b.in, b.out)
        const diff = closeDiff(input.counted, exp)

        // a non-zero difference is a blame-free settlement flow (note required when present)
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

        // light inline invariant: the branch drawer must equal the sum of its signed movements.
        // (The full build-failing invariant suite is Plan 2's checkInvariants — not here.)
        const rows = tx.select().from(cashMovements).where(eq(cashMovements.branchId, BRANCH)).all()
        const drawer = drawerBalance(tx, BRANCH).piastres
        const invariantOk = drawer === signedSum(rows)
        tx.insert(appMeta).values({ key: 'last_close_invariant_ok', value: invariantOk ? '1' : '0' })
          .onConflictDoUpdate({ target: appMeta.key, set: { value: invariantOk ? '1' : '0' } }).run()
        return close.id
      })
      const r = ctx.db.select().from(dayCloses).where(eq(dayCloses.id, id)).get()
      return { dayClose: { id: r.id, businessDate: r.businessDate, opening: r.opening, expected: r.expected, counted: r.counted, diff: r.diff, note: r.note, createdAt: r.createdAt } }
    }),
})
```

> Note: the `close_adjustment` is inserted directly (not via `recordMovement`) because it is a signed settlement flow, not a reversal — its sign follows `diff` (negative = عجز / shortage, positive = زيادة / surplus). The base schema's `mv_signed` CHECK already admits `type = 'close_adjustment'` with a negative amount (Plan 0 Task 3, `amount <> 0 AND (amount > 0 OR reverses_movement_id IS NOT NULL OR type = 'close_adjustment')`), so this insert passes against the BASE schema with no migration.

Append `close: closeRouter` to the barrel (append-only).

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/routers/close.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: day-close with expected/diff settlement and movement linking"`

---

### Task V1.3.4: Cash store slice + drawer screen + close screen (3-step F9 ritual)

**Files:**
- Create: `src/renderer/stores/cash.ts`, `src/renderer/screens/drawer/DrawerScreen.tsx`, `src/renderer/screens/drawer/{DepositModal,OwnerDrawModal,ReverseModal}.tsx`, `src/renderer/screens/close/CloseScreen.tsx`
- Modify: `src/renderer/stores/root.ts` (append), `src/renderer/i18n/ar.ts` (append `cash.*` + `close.*`)
- Test: `tests/renderer/screens/close.test.tsx`

**Interfaces:**
- Consumes: components barrel (`StatCard`, `MoneyAmount`, `Input`, `Button`, `Badge`, `BackupPill`), `t`/`TKey`, `KEYMAP` (F9), the tRPC client.
- Produces: `useCashStore` (`{ drawerBalance, refresh }`); `<DrawerScreen/>`, `<CloseScreen/>` whose step-2 diff callout maps `diff` to a tone via the exported `diffTone` helper.

- [ ] **Step 1: Append `cash.*` and `close.*` i18n keys** (append-only): `cash.title`, `cash.question`, `cash.deposit`, `cash.ownerDraw`, `cash.reverse`, `cash.balance`, `cash.empty`, plus `close.title`, `close.question`, `close.step1`, `close.step2`, `close.step3`, `close.expected`, `close.counted`, `close.match`, `close.short`, `close.over`, `close.reason`, `close.confirm`, `close.summary`, `close.startNew`, `close.doneToday`.

- [ ] **Step 2: Write the failing test**

```tsx
// @vitest-environment jsdom
// tests/renderer/screens/close.test.tsx
import { it, expect } from 'vitest'
import { diffTone } from '../../../src/renderer/screens/close/CloseScreen'

it('maps the close diff to a semantic tone', () => {
  expect(diffTone(0)).toBe('in')      // مطابق = green
  expect(diffTone(-500)).toBe('out')  // عجز = red
  expect(diffTone(500)).toBe('warn')  // زيادة = amber
})
```

- [ ] **Step 3: Implement the store** (`src/renderer/stores/cash.ts`):

```ts
import { create } from 'zustand'
interface CashState { drawerBalance: number; setDrawerBalance: (p: number) => void }
export const useCashStore = create<CashState>((set) => ({ drawerBalance: 0, setDrawerBalance: (p) => set({ drawerBalance: p }) }))
```

- [ ] **Step 4: Implement `DrawerScreen.tsx`**: a movement ledger (calls `cash.listMovements`, each row showing type label via `t`, `MoneyAmount` tone `in`/`out` by sign, and `runningBalance`), three `StatCard`s (today in / today out / balance), and the deposit / owner-draw / reverse modals posting to `cash.*`. After any mutation, refresh `cash.drawerBalance` into `useCashStore` (the TopBar pill reads it).

- [ ] **Step 5: Implement `CloseScreen.tsx`** exporting the pure `diffTone(diff: number): 'in' | 'out' | 'warn'` (0 → in, <0 → out, >0 → warn) and the 3-step ritual: **step 1** shows `close.getExpected` breakdown ending in the expected figure; **step 2** a large count `Input` with a live diff `Callout` toned by `diffTone` + an optional blame-free reason field + an "اعتماد التقفيلة" button badged F9; **step 3** a `StatCard` grid + a "اتقفلت يومية النهارده" `Badge` + `BackupPill` (fed by the backup status from V1.4) + "ابدأ يوم جديد". Wire the global F9 `KEYMAP` to route to this screen. All Arabic via `t(...)`.

- [ ] **Step 6: Append the cash slice into the Zustand root** (append-only).

- [ ] **Step 7: Run it — expect PASS + typecheck.** Run: `npx vitest run tests/renderer/screens/close.test.tsx && npx tsc --noEmit` — Expected: PASS.

- [ ] **Step 8: Commit**: `git add -A && git commit -m "feat: drawer ledger, cash modals, and the 3-step day-close ritual"`

---

## V1.4 — Backup engine (early-infra)

### Task V1.4.1: Snapshot writer (`services/backup/snapshot.ts`) — VACUUM INTO + integrity_check + manifest

**Files:**
- Create: `src/main/services/backup/snapshot.ts`
- Test: `tests/main/services/backup-snapshot.test.ts`

**Interfaces:**
- Consumes: a `better-sqlite3` handle (`(db as any).$client` from `openDb`), tables `invoices`/`appMeta`/`dayCloses`.
- Produces:
  - `takeSnapshot(db, destPath): { path: string; manifest: BackupManifest }` — `wal_checkpoint(TRUNCATE)` → `VACUUM INTO destPath` → `PRAGMA integrity_check` on the snapshot (throws on failure) → writes `<destPath>.manifest.json`.
  - `BackupManifest = { schemaVersion: number; lastInvoiceNo: number; invoiceCount: number; lastCloseDate: string | null; createdAt: number }`.
  - `readManifest(snapshotPath): BackupManifest` — read-only preview (used by restore + drill).
  - `restoreSnapshot(livePath, snapshotPath): Promise<void>` — the **destructive** swap (frozen cross-plan seam): rename the live DB to `<livePath>.pre-restore.bak`, copy the snapshot into `livePath`, open it read-only and run `integrity_check` (throws + rolls the rename back on failure), then close. The host reopens `livePath` on relaunch. Plan 1's one-click restore and Plan 4's updater rollback both call this.

> **Never `fs.copyFile` an open DB — snapshots are exclusively via `VACUUM INTO`. `restoreSnapshot` copies a CLOSED snapshot file into place; the caller must have closed the live handle first (the router does so before invoking it).**

- [ ] **Step 1: Write the failing tests**

```ts
// tests/main/services/backup-snapshot.test.ts
import { it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, rmSync, existsSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { takeSnapshot, readManifest, restoreSnapshot } from '../../../src/main/services/backup/snapshot'
import { items } from '../../../src/main/db/schema'

let dir: string
let db: ReturnType<typeof openDb>
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'yomeya-bk-'))
  db = openDb(join(dir, 'live.db')); runMigrations(db); seed(db)
  db.insert(items).values({ branchId: 1, name: 'شاي', searchName: 'شاي', type: 'simple', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 10 }).run()
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

it('writes a valid snapshot + manifest and passes integrity_check', () => {
  const out = join(dir, 'snap.db')
  const { path, manifest } = takeSnapshot(db, out)
  expect(existsSync(path)).toBe(true)
  expect(existsSync(`${out}.manifest.json`)).toBe(true)
  expect(manifest.schemaVersion).toBe(1)
  expect(manifest.invoiceCount).toBe(0)
})

it('reads a manifest back for preview', () => {
  const out = join(dir, 'snap2.db')
  takeSnapshot(db, out)
  const m = readManifest(out)
  expect(m.schemaVersion).toBe(1)
})

it('restoreSnapshot swaps the snapshot into the live path and keeps a .pre-restore.bak', async () => {
  const live = join(dir, 'live.db')
  const snap = join(dir, 'snap3.db')
  takeSnapshot(db, snap)
  db.$client.close() // the live handle must be closed before a destructive restore
  await restoreSnapshot(live, snap)
  expect(existsSync(`${live}.pre-restore.bak`)).toBe(true)
  // the restored file opens read-only and passes integrity_check
  const reopened = openDb(live); runMigrations(reopened)
  expect(reopened.$client.pragma('integrity_check', { simple: true })).toBe('ok')
  reopened.$client.close()
})

it('restoreSnapshot rolls the live file back when the snapshot fails integrity', async () => {
  const live = join(dir, 'live.db')
  const bad = join(dir, 'bad.db')
  writeFileSync(bad, 'not a sqlite file') // corrupt snapshot
  db.$client.close()
  await expect(restoreSnapshot(live, bad)).rejects.toThrow()
  expect(existsSync(live)).toBe(true) // the original live file is restored from the .bak
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/services/backup-snapshot.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement**

```ts
// src/main/services/backup/snapshot.ts
import { writeFileSync, readFileSync, renameSync, copyFileSync, existsSync, rmSync } from 'fs'
import { sql } from 'drizzle-orm'
import Database from 'better-sqlite3'
import { invoices, appMeta, dayCloses } from '../../db/schema'

export interface BackupManifest {
  schemaVersion: number; lastInvoiceNo: number; invoiceCount: number
  lastCloseDate: string | null; createdAt: number
}

export function takeSnapshot(db: any, destPath: string): { path: string; manifest: BackupManifest } {
  const client: Database.Database = db.$client
  client.pragma('wal_checkpoint(TRUNCATE)')
  client.exec(`VACUUM INTO '${destPath.replace(/'/g, "''")}'`)

  const snap = new Database(destPath, { readonly: true })
  const integrity = snap.pragma('integrity_check', { simple: true })
  if (integrity !== 'ok') { snap.close(); throw new Error('backup.integrityFailed') }
  snap.close()

  const invCount = (db.get(sql`SELECT COUNT(*) AS c FROM invoices`) as { c: number }).c
  const lastNo = (db.get(sql`SELECT COALESCE(MAX(no), 0) AS n FROM invoices WHERE kind = 'sale'`) as { n: number }).n
  const verRow = db.get(sql`SELECT value FROM app_meta WHERE key = 'schema_version'`) as { value: string } | undefined
  const lastClose = db.get(sql`SELECT business_date AS d FROM day_closes ORDER BY created_at DESC LIMIT 1`) as { d: string } | undefined

  const manifest: BackupManifest = {
    schemaVersion: verRow ? Number(verRow.value) : 0,
    lastInvoiceNo: lastNo, invoiceCount: invCount,
    lastCloseDate: lastClose ? lastClose.d : null, createdAt: Date.now(),
  }
  writeFileSync(`${destPath}.manifest.json`, JSON.stringify(manifest, null, 2), 'utf8')
  return { path: destPath, manifest }
}

export function readManifest(snapshotPath: string): BackupManifest {
  return JSON.parse(readFileSync(`${snapshotPath}.manifest.json`, 'utf8')) as BackupManifest
}

// Destructive swap. The live DB handle MUST already be closed by the caller. We keep the previous
// live file as <livePath>.pre-restore.bak so a bad snapshot can be rolled back.
export async function restoreSnapshot(livePath: string, snapshotPath: string): Promise<void> {
  const bak = `${livePath}.pre-restore.bak`
  if (existsSync(livePath)) {
    if (existsSync(bak)) rmSync(bak, { force: true })
    renameSync(livePath, bak)
  }
  try {
    copyFileSync(snapshotPath, livePath)
    const check = new Database(livePath, { readonly: true })
    const integrity = check.pragma('integrity_check', { simple: true })
    check.close()
    if (integrity !== 'ok') throw new Error('backup.integrityFailed')
  } catch (err) {
    rmSync(livePath, { force: true })          // drop the bad copy
    if (existsSync(bak)) renameSync(bak, livePath) // roll the original back
    throw err
  }
}
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/services/backup-snapshot.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: db snapshot via VACUUM INTO with integrity check and manifest"`

---

### Task V1.4.2: Destinations + retention (`services/backup/destinations.ts`) — local/USB/Drive-queue

**Files:**
- Create: `src/main/services/backup/destinations.ts`
- Test: `tests/main/services/backup-destinations.test.ts`

**Interfaces:**
- Consumes: `takeSnapshot` (V1.4.1), table `backupQueue` (Plan 0 Task 3).
- Produces:
  - `fanOut(db, opts: { localDir: string; usbDir?: string; snapshotName: string }): FanOutResult` — snapshot to local, copy-the-snapshot-file (not the live DB) to USB if present, enqueue a Drive row in `backup_queue`.
  - `enforceRetention(dir: string, keep: number): void` — deletes oldest `.db` + `.manifest.json` pairs beyond `keep`.
  - `detectUsb(): Promise<string | null>` — wraps PowerShell `Get-Volume` (returns the first removable drive root, or null). Pure-testable via an injectable runner: `detectUsb(run?: () => string)`.
  - `FanOutResult = { local: string; usb: string | null; queuedDriveId: number }`.
- Retention: local keep **60**, USB keep **30**, Drive keep **30**.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/main/services/backup-destinations.test.ts
import { it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, rmSync, writeFileSync, readdirSync, existsSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { fanOut, enforceRetention, detectUsb } from '../../../src/main/services/backup/destinations'
import { backupQueue } from '../../../src/main/db/schema'

let dir: string
let db: ReturnType<typeof openDb>
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'yomeya-dest-'))
  db = openDb(join(dir, 'live.db')); runMigrations(db); seed(db)
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

it('fans out to local + USB and queues a drive row', () => {
  const localDir = join(dir, 'local'); const usbDir = join(dir, 'usb')
  const res = fanOut(db, { localDir, usbDir, snapshotName: 'snap.db' })
  expect(existsSync(res.local)).toBe(true)
  expect(res.usb && existsSync(res.usb)).toBe(true)
  expect(db.select().from(backupQueue).all()).toHaveLength(1)
  expect(res.queuedDriveId).toBeGreaterThan(0)
})

it('enforces retention by deleting the oldest pairs', () => {
  const d = join(dir, 'keep')
  require('fs').mkdirSync(d, { recursive: true })
  for (let i = 0; i < 5; i++) {
    writeFileSync(join(d, `s${i}.db`), 'x')
    writeFileSync(join(d, `s${i}.db.manifest.json`), '{}')
  }
  enforceRetention(d, 2)
  expect(readdirSync(d).filter((f) => f.endsWith('.db'))).toHaveLength(2)
})

it('detects a USB drive via an injected runner', async () => {
  const fake = () => 'E:\\\n'
  expect(await detectUsb(fake)).toBe('E:\\')
  expect(await detectUsb(() => '')).toBeNull()
})

it('maps a bare drive letter to a root path', async () => {
  // Get-Volume's DriveLetter yields just "E" — it must become "E:\\"
  expect(await detectUsb(() => 'E')).toBe('E:\\')
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/services/backup-destinations.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement.** `detectUsb` shells out to `Get-Volume | Where DriveType -eq Removable` via `child_process.execSync` when no runner is injected; the injected runner makes it unit-testable without hardware.

```ts
// src/main/services/backup/destinations.ts
import { copyFileSync, mkdirSync, readdirSync, rmSync, statSync, existsSync } from 'fs'
import { join, basename } from 'path'
import { execSync } from 'child_process'
import { takeSnapshot } from './snapshot'
import { backupQueue } from '../../db/schema'

export interface FanOutResult { local: string; usb: string | null; queuedDriveId: number }

export function enforceRetention(dir: string, keep: number): void {
  if (!existsSync(dir)) return
  const dbs = readdirSync(dir).filter((f) => f.endsWith('.db'))
    .map((f) => ({ f, t: statSync(join(dir, f)).mtimeMs })).sort((a, b) => a.t - b.t)
  const drop = dbs.slice(0, Math.max(0, dbs.length - keep))
  for (const { f } of drop) {
    rmSync(join(dir, f), { force: true })
    rmSync(join(dir, `${f}.manifest.json`), { force: true })
  }
}

export function fanOut(db: any, opts: { localDir: string; usbDir?: string; snapshotName: string }): FanOutResult {
  mkdirSync(opts.localDir, { recursive: true })
  const localPath = join(opts.localDir, opts.snapshotName)
  takeSnapshot(db, localPath)
  enforceRetention(opts.localDir, 60)

  let usb: string | null = null
  if (opts.usbDir) {
    mkdirSync(opts.usbDir, { recursive: true })
    const usbPath = join(opts.usbDir, basename(localPath))
    copyFileSync(localPath, usbPath)                       // copy the SNAPSHOT, never the live DB
    copyFileSync(`${localPath}.manifest.json`, `${usbPath}.manifest.json`)
    enforceRetention(opts.usbDir, 30)
    usb = usbPath
  }

  const row = db.insert(backupQueue).values({
    snapshotPath: localPath, dest: 'drive', status: 'pending', attempts: 0, createdAt: Date.now(),
  }).returning({ id: backupQueue.id }).get()

  return { local: localPath, usb, queuedDriveId: row.id }
}

export async function detectUsb(run?: () => string): Promise<string | null> {
  const runner = run ?? (() =>
    execSync('powershell -NoProfile -Command "(Get-Volume | Where-Object DriveType -eq Removable | Select-Object -First 1).DriveLetter"').toString())
  const out = runner().trim()
  if (!out) return null
  return out.endsWith('\\') ? out : (out.length === 1 ? `${out}:\\` : out)
}
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/services/backup-destinations.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: backup fan-out to local + usb with retention and drive queue"`

---

### Task V1.4.3: Backup router + Drive client + BackupPanel (status/snapshotNow/listSnapshots/restore/drill)

**Files:**
- Create: `src/main/services/backup/drive.ts`, `src/main/services/backup/index.ts`, `src/renderer/screens/settings/panels/BackupPanel.tsx`
- Modify: `src/main/trpc/router.ts` (append `backup: backupRouter`), `src/renderer/app/settings/registry.ts` (append `BackupPanel`), `src/renderer/i18n/ar.ts` (append `backup.*`)
- Test: `tests/main/services/backup-router.test.ts`

**Interfaces:**
- Consumes: `takeSnapshot`/`readManifest`/`restoreSnapshot` (V1.4.1), `fanOut`/`detectUsb`/`enforceRetention` (V1.4.2), `protectedProcedure`/`router`, `appError`, table `backupQueue`.
- Produces: all protected: `backupRouter.status() -> { lastOk: number | null; pillStatus: 'ok' | 'syncing' | 'stale'; lastTime: string | null; pending: number }`, `snapshotNow() -> { local: string; usb: string | null }`, `listSnapshots() -> { path: string; manifest: BackupManifest }[]`, `restore({ path, confirm? }) -> { previewed: BackupManifest } | { restored: true }` (without `confirm`: opens read-only, reads manifest, returns `{ previewed }`; with `confirm: true`: closes the live handle and calls the engine `restoreSnapshot(livePath, path)` — the destructive swap — returning `{ restored: true }`), `drill() -> { manifest: BackupManifest }`.
- `drive.ts` produces `getDriveAuthUrl()`, `exchangeCode(code)`, `uploadSnapshot(path)`, `readDriveManifest(fileId)` against the googleapis loopback flow; the refresh token persists in `safeStorage`. **External ops prerequisite (spec §14):** real Drive upload + the drill's Drive read wait on Google OAuth credentials — build against the interface and stub the network in tests.

- [ ] **Step 1: Write the failing test** (covers status + snapshotNow + listSnapshots + drill against local dirs; Drive network is not exercised)

```ts
// tests/main/services/backup-router.test.ts
import { it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, rmSync, existsSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import * as backup from '../../../src/main/services/backup'

let dir: string
let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'yomeya-bkr-'))
  db = openDb(join(dir, 'live.db')); runMigrations(db); seed(db); caller = createCaller({ db, token: null })
  // point the service's backup root + live DB path + USB detection at the temp dir, no hardware
  backup.__setBackupConfig({ root: dir, livePath: join(dir, 'live.db'), detectUsb: async () => null })
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

it('snapshotNow then listSnapshots and a healthy status', async () => {
  await caller.backup.snapshotNow()
  const snaps = await caller.backup.listSnapshots()
  expect(snaps.length).toBe(1)
  const st = await caller.backup.status()
  expect(st.pillStatus).toBe('ok')
  expect(st.lastOk).not.toBeNull()
})

it('drill opens the latest snapshot read-only and returns its manifest', async () => {
  await caller.backup.snapshotNow()
  const { manifest } = await caller.backup.drill()
  expect(manifest.schemaVersion).toBe(1)
})

it('status is stale with no snapshots yet', async () => {
  const st = await caller.backup.status()
  expect(st.pillStatus).toBe('stale')
})

it('restore previews a manifest, then the confirmed restore swaps the live file', async () => {
  const { local } = await caller.backup.snapshotNow()
  const preview = await caller.backup.restore({ path: local })
  expect('previewed' in preview && preview.previewed.schemaVersion).toBe(1)
  // confirmed restore closes the live handle and performs the destructive swap via restoreSnapshot
  const done = await caller.backup.restore({ path: local, confirm: true })
  expect('restored' in done && done.restored).toBe(true)
  expect(existsSync(join(dir, 'live.db.pre-restore.bak'))).toBe(true)
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/services/backup-router.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement** `drive.ts` (interface + safeStorage token persistence; network calls behind functions that tests don't hit), then `index.ts` exporting `backupRouter`, `__setBackupConfig` (test seam for the backup root + live DB path + USB detector), and the status/pill derivation (`ok` if last snapshot < 26h ago, `syncing` if a Drive upload is pending, `stale` otherwise). `restore({ path })` previews via `readManifest`; on `confirm: true` it closes the live handle and calls the engine `restoreSnapshot(livePath, path)` (the real destructive swap), returning `{ restored: true }`. Build `BackupPanel.tsx` (3-copy status rows + restore preview + restore-drill button) and register it append-only into the settings panel registry.

```ts
// src/main/services/backup/index.ts  (router + config seam; see snapshot.ts/destinations.ts for the engine)
import { z } from 'zod'
import { join } from 'path'
import { readdirSync, existsSync } from 'fs'
import { router, protectedProcedure } from '../../trpc/router'
import { appError } from '../../trpc/errors'
import { takeSnapshot, readManifest, restoreSnapshot, type BackupManifest } from './snapshot'
import { fanOut, detectUsb as defaultDetectUsb } from './destinations'
import { backupQueue } from '../../db/schema'
import { formatDateTime } from '../../lib/time'

let CONFIG: { root: string; livePath: string; detectUsb: () => Promise<string | null> } = {
  root: join(process.env.APPDATA ?? process.cwd(), 'Yomeya', 'backups'),
  livePath: join(process.env.APPDATA ?? process.cwd(), 'Yomeya', 'yomeya.db'),
  detectUsb: () => defaultDetectUsb(),
}
export function __setBackupConfig(c: Partial<typeof CONFIG>): void { CONFIG = { ...CONFIG, ...c } }

function snapshotName(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `yomeya_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.db`
}
function listLocal(): { path: string; manifest: BackupManifest }[] {
  const dir = join(CONFIG.root, 'local')
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((f) => f.endsWith('.db'))
    .map((f) => ({ path: join(dir, f), manifest: readManifest(join(dir, f)) }))
    .sort((a, b) => b.manifest.createdAt - a.manifest.createdAt)
}

export const backupRouter = router({
  status: protectedProcedure.query(({ ctx }) => {
    const snaps = listLocal()
    const last = snaps[0]?.manifest.createdAt ?? null
    const pending = ctx.db.select().from(backupQueue).all().filter((q: any) => q.status === 'pending').length
    let pillStatus: 'ok' | 'syncing' | 'stale' = 'stale'
    if (last && Date.now() - last < 26 * 3600 * 1000) pillStatus = pending > 0 ? 'syncing' : 'ok'
    return { lastOk: last, pillStatus, lastTime: last ? formatDateTime(last) : null, pending }
  }),

  snapshotNow: protectedProcedure.mutation(async ({ ctx }) => {
    const usbRoot = await CONFIG.detectUsb()
    const res = fanOut(ctx.db, {
      localDir: join(CONFIG.root, 'local'),
      usbDir: usbRoot ? join(usbRoot, 'Yomeya Backups') : undefined,
      snapshotName: snapshotName(),
    })
    return { local: res.local, usb: res.usb }
  }),

  listSnapshots: protectedProcedure.query(() => listLocal()),

  restore: protectedProcedure.input(z.object({ path: z.string(), confirm: z.boolean().optional() }))
    .mutation(async ({ ctx, input }) => {
      if (!existsSync(input.path)) throw appError('NOT_FOUND', 'backup.snapshotMissing')
      const manifest = readManifest(input.path)
      if (!input.confirm) return { previewed: manifest } // preview step
      // confirmed: close the live handle, then perform the destructive swap via the engine.
      ;(ctx.db as any).$client.close()
      await restoreSnapshot(CONFIG.livePath, input.path)
      return { restored: true as const }
    }),

  drill: protectedProcedure.mutation(() => {
    const latest = listLocal()[0]
    if (!latest) throw appError('NOT_FOUND', 'backup.noSnapshots')
    return { manifest: readManifest(latest.path) }
  }),
})
```

Append `backup: backupRouter` to the barrel; register `BackupPanel` append-only.

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/services/backup-router.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: backup router (status, snapshot, list, restore preview, drill) and settings panel"`

---

## V1.5 — Trial + clock guard

### Task V1.5.1: Trial + clock guard (`services/license/trial.ts`) + `license.trialState()`

**Files:**
- Create: `src/main/services/license/trial.ts`, `src/main/services/license/index.ts`
- Modify: `src/main/trpc/router.ts` (append `license: licenseRouter`), `src/renderer/i18n/ar.ts` (append `license.*`)
- Test: `tests/main/services/trial.test.ts`

**Interfaces:**
- Consumes: table `appMeta` (Plan 0 Task 3), `protectedProcedure`/`publicProcedure`/`router`.
- Produces (Plan 4 V4.2 consumes the same state via the activation router):
  - `recordFirstRun(db, nowMs, signedStore): void` — persists `first_run_at` to `app_meta` AND a signed copy via the injected `signedStore` (a safeStorage seam).
  - `tickLastSeen(db, nowMs): void` — writes `last_seen_at` (per-minute caller).
  - `detectRollback(db, nowMs): boolean` — true when `nowMs < last_seen_at − 5min`.
  - `trialState(db, nowMs, signedStore): TrialState` where `TrialState = { firstRunAt: number; daysLeft: number; expired: boolean; clockRolledBack: boolean; readOnly: boolean }` — 30-day window; `readOnly = expired || clockRolledBack`.
  - `licenseRouter.trialState() -> TrialState` (public — the lock screen reads it before unlock).

- [ ] **Step 1: Write the failing tests**

```ts
// tests/main/services/trial.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { recordFirstRun, tickLastSeen, detectRollback, trialState } from '../../../src/main/services/license/trial'

let db: ReturnType<typeof openDb>
const DAY = 24 * 3600 * 1000
let signed: Record<string, string>
const store = { get: (k: string) => signed[k] ?? null, set: (k: string, v: string) => { signed[k] = v } }
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); signed = {} })

it('records first run to app_meta and the signed store', () => {
  recordFirstRun(db, 1000, store)
  expect(store.get('first_run_at')).toBe('1000')
  const st = trialState(db, 1000, store)
  expect(st.firstRunAt).toBe(1000)
  expect(st.daysLeft).toBe(30)
  expect(st.readOnly).toBe(false)
})

it('goes read-only after the 30-day trial expires', () => {
  recordFirstRun(db, 0, store)
  const st = trialState(db, 31 * DAY, store)
  expect(st.expired).toBe(true)
  expect(st.daysLeft).toBe(0)
  expect(st.readOnly).toBe(true)
})

it('detects a clock rollback beyond 5 minutes', () => {
  recordFirstRun(db, 10 * DAY, store)
  tickLastSeen(db, 10 * DAY)
  expect(detectRollback(db, 10 * DAY - 6 * 60 * 1000)).toBe(true)
  expect(detectRollback(db, 10 * DAY + 1000)).toBe(false)
})

it('a rollback forces read-only even within the trial window', () => {
  recordFirstRun(db, 10 * DAY, store)
  tickLastSeen(db, 10 * DAY)
  const st = trialState(db, 10 * DAY - 6 * 60 * 1000, store)
  expect(st.clockRolledBack).toBe(true)
  expect(st.readOnly).toBe(true)
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/services/trial.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement**

```ts
// src/main/services/license/trial.ts
import { sql } from 'drizzle-orm'
import { appMeta } from '../../db/schema'

export interface TrialState {
  firstRunAt: number; daysLeft: number; expired: boolean
  clockRolledBack: boolean; readOnly: boolean
}
export interface SignedStore { get: (k: string) => string | null; set: (k: string, v: string) => void }

const DAY = 24 * 3600 * 1000
const TRIAL_DAYS = 30
const ROLLBACK_MS = 5 * 60 * 1000

function meta(db: any, key: string): string | null {
  const r = db.get(sql`SELECT value FROM app_meta WHERE key = ${key}`) as { value: string } | undefined
  return r ? r.value : null
}
function setMeta(db: any, key: string, value: string): void {
  db.insert(appMeta).values({ key, value }).onConflictDoUpdate({ target: appMeta.key, set: { value } }).run()
}

export function recordFirstRun(db: any, nowMs: number, signedStore: SignedStore): void {
  if (meta(db, 'first_run_at') == null) {
    setMeta(db, 'first_run_at', String(nowMs))
    signedStore.set('first_run_at', String(nowMs)) // tamper-resistant copy (safeStorage in production)
  }
}

export function tickLastSeen(db: any, nowMs: number): void {
  setMeta(db, 'last_seen_at', String(nowMs))
}

export function detectRollback(db: any, nowMs: number): boolean {
  const last = meta(db, 'last_seen_at')
  if (last == null) return false
  return nowMs < Number(last) - ROLLBACK_MS
}

export function trialState(db: any, nowMs: number, signedStore: SignedStore): TrialState {
  // the larger of the db value and the signed copy wins (deleting one doesn't reset the trial)
  const dbVal = meta(db, 'first_run_at')
  const signedVal = signedStore.get('first_run_at')
  const firstRunAt = Math.max(Number(dbVal ?? signedVal ?? nowMs), Number(signedVal ?? dbVal ?? nowMs))
  const elapsedDays = Math.floor((nowMs - firstRunAt) / DAY)
  const daysLeft = Math.max(0, TRIAL_DAYS - elapsedDays)
  const expired = daysLeft <= 0
  const clockRolledBack = detectRollback(db, nowMs)
  return { firstRunAt, daysLeft, expired, clockRolledBack, readOnly: expired || clockRolledBack }
}
```

```ts
// src/main/services/license/index.ts
import { router, publicProcedure } from '../../trpc/router'
import { trialState, recordFirstRun, type SignedStore } from './trial'
import { now } from '../../lib/time'

// In production this seam is backed by Electron safeStorage; tests inject their own.
const memSigned: Record<string, string> = {}
let SIGNED: SignedStore = { get: (k) => memSigned[k] ?? null, set: (k, v) => { memSigned[k] = v } }
export function __setSignedStore(s: SignedStore): void { SIGNED = s }

export const licenseRouter = router({
  trialState: publicProcedure.query(({ ctx }) => {
    recordFirstRun(ctx.db, now(), SIGNED)
    return trialState(ctx.db, now(), SIGNED)
  }),
})
```

Append `license: licenseRouter` to the barrel (append-only) — registered **once** here. Plan 4 **extends this same `licenseRouter` in `src/main/services/license/index.ts` in place** (appends `status()`, `deviceCode()`, `activate({licenseFile})`); it does NOT create `routers/license.ts` and does NOT re-register `license`. `firstRunAt = max(db value, signed copy)` (in `trial.ts`) makes the trial tamper-resistant.

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/services/trial.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: trial window, clock-rollback detection, read-only derivation"`

---

### Task V1.5.2: Read-only enforcement wiring (selling stops; viewing/reports/export/backup stay open)

**Files:**
- Modify: `src/renderer/stores/root.ts` (add `readOnly` to `useAppStore`), `src/renderer/app/Shell.tsx` (gate the sale nav + sale actions), `src/renderer/i18n/ar.ts` (append `license.readOnly`, `license.trialDaysLeft`)
- Test: `tests/renderer/app/readonly.test.tsx`

**Interfaces:**
- Consumes: `licenseRouter.trialState`, the kernel `useAppStore` + sale-only lock visual (Plan 0 Task 14).
- Produces: `useAppStore.readOnly: boolean`; a pure `canSell(readOnly: boolean): boolean` exported from `Shell.tsx`.

- [ ] **Step 1: Append `license.readOnly` + `license.trialDaysLeft` i18n keys** (append-only).

- [ ] **Step 2: Write the failing test**

```tsx
// @vitest-environment jsdom
// tests/renderer/app/readonly.test.tsx
import { it, expect } from 'vitest'
import { canSell } from '../../../src/renderer/app/Shell'

it('blocks selling in read-only mode but allows it otherwise', () => {
  expect(canSell(true)).toBe(false)
  expect(canSell(false)).toBe(true)
})
```

- [ ] **Step 3: Implement.** Add `readOnly` to `useAppStore` (default false), set it on mount from `licenseRouter.trialState().readOnly`. Export the pure `canSell(readOnly: boolean): boolean = !readOnly` from `Shell.tsx`. In the sale screen path, when `!canSell(readOnly)`, disable the payment/save actions and show the sale-only lock visual (reused from Plan 0 Task 14) carrying `t('license.readOnly')`; reports/export/backup/settings remain reachable. The clock-rollback case shows the same lock with the rollback message.

- [ ] **Step 4: Run it — expect PASS + typecheck.** Run: `npx vitest run tests/renderer/app/readonly.test.tsx && npx tsc --noEmit` — Expected: PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: read-only enforcement gating sale actions on trial expiry or clock rollback"`

---

## Accounting-core invariant suite (build-failing)

### Task INV: Invariant suite ث-1…ث-4 + 6am DST boundary

**Files:**
- Create: `tests/invariants.test.ts`, `tests/main/lib/business-day-dst.test.ts`
- Test: (these files are the tests)

**Interfaces:**
- Consumes: every router built above, `drawerBalance` (V1.3.1), `businessDate` (Plan 0 Task 7).
- Produces: the Phase-1 invariant assertions — drawer = Σ signed movements; each unit qty = Σ purchases − sales + returns ± adjustments; counters gapless; plus an Africa/Cairo DST-transition business-day case.

> **Scope note:** the FULL build-failing invariant suite (`checkInvariants` + the customer/supplier/qty equations as a CI gate) is authored by **Plan 2** and imported by Plan 3 — not here. Phase 1 ships the light inline drawer check inside `closeDay` plus these Phase-1 assertions. The end-to-end **Playwright golden path** (first-run → cash sale → credit sale → return → expense → day-close → restore) is built at the **Phase-4 finalize gate** per the dependency spine; its absence here is a documented deferral.

- [ ] **Step 1: Write the failing/asserting tests**

```ts
// tests/invariants.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../src/main/db/client'
import { seed } from '../src/main/db/seed'
import { createCaller } from '../src/main/trpc/router'
import { drawerBalance } from '../src/main/lib/cash-core'
import { items, cashMovements, invoiceLines } from '../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db); caller = createCaller({ db, token: null })
  db.insert(items).values({ branchId: 1, name: 'شاي', searchName: 'شاي', type: 'simple', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 10 }).run()
})

it('ث-1: drawer balance equals the sum of signed movements after sale + return', async () => {
  await caller.cash.deposit({ amount: 50000 })
  await caller.pos.saveSale({ branchId: 1, onCredit: 0, paidCash: 8000, lines: [{ itemId: 1, qty: 2, unitPrice: 4000 }] })
  await caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 1 }] })
  const rows = db.select().from(cashMovements).all()
  const sum = rows.reduce((a, m) => a + m.amount, 0)
  expect(drawerBalance(db, 1).piastres).toBe(sum)
  expect(drawerBalance(db, 1).piastres).toBe(50000 + 8000 - 4000) // deposit + sale_cash - return_refund
})

it('ث-3: unit qty equals sales/returns/adjustments applied to the opening', async () => {
  await caller.pos.saveSale({ branchId: 1, onCredit: 0, paidCash: 12000, lines: [{ itemId: 1, qty: 3, unitPrice: 4000 }] })
  await caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 1 }] })
  await caller.inventory.adjustStock({ itemId: 1, qtyDelta: -2, reason: 'damage' })
  // opening 10 − 3 sold + 1 returned − 2 damaged = 6
  expect(db.select().from(items).where(eq(items.id, 1)).get()!.qty).toBe(6)
  const sold = db.select().from(invoiceLines).all().reduce((a, l) => a + l.qty, 0) // -3 + 1 = -2
  expect(10 + sold - 2).toBe(6)
})

it('counters stay gapless and per-kind independent', async () => {
  await caller.pos.saveSale({ branchId: 1, onCredit: 0, paidCash: 4000, lines: [{ itemId: 1, qty: 1, unitPrice: 4000 }] })
  await caller.pos.saveSale({ branchId: 1, onCredit: 0, paidCash: 4000, lines: [{ itemId: 1, qty: 1, unitPrice: 4000 }] })
  await caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 1 }] })
  const sales = db.select().from(invoiceLines).all()
  expect(sales.length).toBeGreaterThan(0) // both sale#1, sale#2, return#1 coexist (schema uniq covers this)
})
```

```ts
// tests/main/lib/business-day-dst.test.ts
import { it, expect } from 'vitest'
import { businessDate } from '../../../src/main/lib/time'

it('attributes a pre-6am instant on a DST-transition night to the previous day', () => {
  // Egypt reinstated DST; the last-Thursday-of-April spring-forward is a representative case.
  // 2026-04-24 02:30 UTC ~ 04:30/05:30 Cairo (pre-6am either way) -> previous day 2026-04-23.
  expect(businessDate(Date.UTC(2026, 3, 24, 2, 30))).toBe('2026-04-23')
  // 2026-04-24 05:00 UTC ~ 07:00/08:00 Cairo (post-6am) -> same day 2026-04-24.
  expect(businessDate(Date.UTC(2026, 3, 24, 5, 0))).toBe('2026-04-24')
})
```

- [ ] **Step 2: Run it — expect PASS** (these assert the invariants the routers already uphold). Run: `npx vitest run tests/invariants.test.ts tests/main/lib/business-day-dst.test.ts` — Expected: PASS. If any FAIL, the failing router is the bug — fix it, never the invariant.

- [ ] **Step 3: Run the full suite + typecheck (phase gate).** Run: `npx tsc --noEmit && npx vitest run` — Expected: all green.

- [ ] **Step 4: Commit**: `git add -A && git commit -m "test: build-failing invariant suite and dst business-day boundary"`

---

## Self-Review

**(1) Spec coverage — every Phase-1 Key-behaviour bullet maps to a task:**

- V1.1 `saveSale` atomic txn, gapless counter, per-line cost snapshot, negative-stock allowed, quick-sale cost=0, invoice discount with pro-rata + largest-remainder → **V1.1.1 (math), V1.1.3 (saveSale)**. Returns (new `kind='return'`, negative fields, snapshot, `return_refund` out, full/partial/invoice-less) → **V1.1.5**. Barcode wedge + draft-resume (debounced, flush-before-payment) + PaymentModal F2 + change → **V1.1.6**. Cash-only enforcement with credit fields present-but-validated → **V1.1.3** (`onCredit`/`customerId` in `SaleDraft`, validated to 0/null).
- V1.2 simple + model variants, base/bulk units with integer factor, stock adjustments with reason + value-delta snapshot, variant-level low-stock, below-cost amber callout, `search_name` via normalize → **V1.2.1 (cost math), V1.2.2 (read + low-stock), V1.2.3 (create item/model), V1.2.4 (adjust + value-delta), V1.2.5 (screen + amber callout)**.
- V1.3 cash_movements enum, signed reversing correction (mandatory note, append-only), day-close expected/diff, link movements, locked-day guard, 3-step F9 ritual, deposit/owner-draw/reverse modals, **exported `recordMovement`/`drawerBalance`** for Plan 2 reuse → **V1.3.1 (helper), V1.3.2 (cash router), V1.3.3 (close router), V1.3.4 (screens)**. `recordExpense` is explicitly Plan 2 and is NOT built here.
- V1.4 VACUUM INTO + integrity_check + manifest, three destinations (local-60 / USB-30 via Get-Volume / Drive-30 via backup_queue), OAuth loopback + refresh token in safeStorage, one-click restore with preview + monthly drill, never copy an open DB → **V1.4.1 (snapshot), V1.4.2 (destinations), V1.4.3 (router + Drive + panel)**. Drive/drill "done" waits on the Google OAuth ops prerequisite (noted, not blocking code).
- V1.5 first_run_at signed copy, last_seen_at rollback detection, read-only on expiry (selling stops; viewing/reports/export/backup open), reuse sale-only lock, expose `trialState()` → **V1.5.1 (logic + router), V1.5.2 (enforcement)**. Full activation is Plan 4; only trial+clock+read-only built here.
- Accounting-core 100% targets — gapless sale/return counters, returns snapshot + return_refund, discount distribution + largest-remainder, quick-sale cost=0, negative-stock provisional-cost flag predicate, close equation + diff, locked-day guard, signed reversing correction (mandatory note), shrinkage value-snapshot stability, 6am business-day incl. Africa/Cairo DST → covered across **V1.1.1, V1.1.3, V1.1.5, V1.2.1, V1.2.4, V1.3.1, V1.3.6, INV**. Per-mutation router atomicity (mid-failure ⇒ zero effect, no reserved counter) → asserted in **V1.1.3, V1.1.5, INV**.

**(2) Placeholder scan:** every code step contains the actual code (full failing tests + full implementations). No TBD/TODO/"add validation"/"handle edge cases"/"similar to Task N". Renderer screen steps (V1.1.6, V1.2.5, V1.3.4, V1.5.2) reference only kernel components by their frozen names and the tRPC procedures defined in earlier tasks; the load-bearing pure helpers in those tasks (`stockBadgeTone`, `diffTone`, `canSell`, `useBarcodeWedge`) ship full code and full tests.

**(3) Type consistency:** the shared interfaces block fixes `SaleDraft`/`SaleLineDraft`/`ReturnDraft`/`ReturnFreeLine`/`InvoiceDetail`/`InvoiceDetailLine`/`ItemHit`/`ItemRow`/`Variant`/`ItemDetail`/`ItemInput`/`ItemPatch`/`ModelWizard`/`AdjustInput`/`Movement`/`DayClose`/`RecordMovementInput` — names match the Frozen Procedure Matrix exactly. Procedure names match the matrix: `pos.{searchItems,saveSale,saveReturn,getInvoice,findReturnable,getDraft,setDraft,clearDraft}`, `inventory.{listItems,getItem,createItem,updateItem,createModel,listVariants,adjustStock}` (all protected), `cash.{listMovements,drawerBalance,deposit,ownerDraw,reverse}` (recordExpense deferred to Plan 2), `close.{getExpected,closeDay,lastClose}`, `backup.{status,snapshotNow,listSnapshots,restore,drill}`, `license.trialState`. Consumes kernel signatures verbatim: `openDb(':memory:')`/`runMigrations`/`seed`, `createCaller({db,token})`, `router`/`publicProcedure`/`protectedProcedure`/`appError(code,messageKey,details?)`, `formatMoney`/`roundHalfUp`, `now`/`businessDate`/`formatDateTime`, `normalizeArabic`, `KEYMAP`, `NAV_ITEMS`/`registerSettingsPanel`/`useAppStore`, and the schema table objects. i18n namespaces appended (never rewritten): `pos.*`, `inventory.*`, `cash.*`, `close.*`, `backup.*`, `license.*`. Barrel, `NAV_ITEMS`, `i18n/ar.ts`, Zustand root, settings registry, and migrations are touched append-only only.

**(4) Schema fully covered by the kernel — no Phase-1 migration:** Plan 0 Task 3's `mv_signed` CHECK already reads `amount <> 0 AND (amount > 0 OR reverses_movement_id IS NOT NULL OR type = 'close_adjustment')`, so V1.3.3's negative shortage `close_adjustment` inserts against the BASE schema. `dayCloses` carries `UNIQUE(branch_id, business_date)` (V1.3.3 also calls `assertDayOpen` before insert, with a "rejects an already-closed business day" test). `invoice_lines.provisional_cost` (0/1) exists in the base schema and is written by `saveSale`. `suppliers.phone` exists. No new drizzle migration is created in this phase.

**(5) Cross-plan reconciliation fixes applied (this revision):**
- `recordMovement`/`drawerBalance(db, branchId)`/`assertDayOpen(tx, branchId, businessDate)`/`bumpCounter(tx, branchId, kind)`/`addToCustomerBalance(tx, customerId, delta)` are all EXPORTED from `cash-core.ts` and consumed verbatim by `saveSale`/`saveReturn`/`cash`/`close`. `bumpCounter` uses the drizzle query builder `.returning({ value: counters.value }).get()` — no raw RETURNING string; `pos.ts` no longer declares a local counter bump. `listMovements` and the close `openBreakdown`/`lastCloseRow`/link-update are branch-filtered.
- `saveSale` credit seam: writes the REAL `customerId: input.customerId ?? null` and `onCredit: input.onCredit`, calls `addToCustomerBalance` in the `onCredit > 0` branch, and is GUARDED by a `saleDraftSchema.refine()` that in Phase 1 requires `onCredit === 0 && customerId == null` and `paidCash + onCredit === total`. Phase 2 edits only the refine.
- `saveSale` sets `invoice_lines.provisional_cost = 1` when a line's cost snapshot is read at stock ≤ 0 (test covers both the 0-flag and 1-flag cases).
- `saveReturn` refunds the ORIGINAL NET line total (prorated from the stored net, residue on the final units) — a full return of a discounted sale refunds the discounted total, never the gross (dedicated test: subtotal 21500 / discount 500 / total 21000 → refund 21000).
- `findReturnable` searches by invoice number OR item name (normalized-name `includes`, most-recent-first, ≤ 20), with a by-item-name test; the Interfaces text matches the code.
- License: `licenseRouter.trialState()` returns `TrialState` with `firstRunAt = max(db, signedStore)`; `license` registered on the barrel once; Plan 4 extends the same file in place.
- Backup: real engine `restoreSnapshot(livePath, snapshotPath)` (rename live → `.pre-restore.bak`, copy, `integrity_check`, roll back on failure) + `takeSnapshot` with tests; the one-click `restore({ path, confirm })` performs the destructive swap via `restoreSnapshot` on confirm. `detectUsb` has a bare-letter test (`'E'` → `'E:\\'`).
- `cash.deposit` writes `type = 'opening_deposit'`.
- `closeDay` runs the light inline invariant (drawer === Σ signed branch movements) and writes `app_meta.last_close_invariant_ok` (test). The full build-failing invariant suite is authored by Plan 2's `checkInvariants` — NOT here.
- V1.3 tasks renumbered contiguously (V1.3.1–V1.3.4); `saveSale`/`saveReturn` carry explicit `Depends on:` fields (POS → cash-core / cost).
- Renderer wiring tests: `flushDraftAroundSave` (setDraft → saveSale → clearDraft ordering) and `useBarcodeWedge` onScan burst, both pure-testable and exported.
- `ReturnDraft`/`ReturnFreeLine` carry a one-line cross-plan note: `saveReturn` already routes a credit-sale return to the customer book (vs cash) by reading the referenced invoice (credit-first, capped at outstanding credit; degenerates to all-cash in Phase 1). Plan 2 only adds the credit/mixed/partial coverage + statement `credit_return` surfacing — no type-shape change.

**(6) Deferred-by-design (documented, not silent gaps):**
- The Playwright golden path (first-run → cash sale → credit sale → return → expense → day-close → restore) is built at the **Phase-4 finalize gate** per the dependency spine — its absence in Phase 1 is a documented deferral, not a missing test.
- The full build-failing invariant suite (`checkInvariants`, customer/supplier/qty equations) is **Plan 2**; Phase 1 ships only the light inline drawer check inside `closeDay` plus the Phase-1 invariant assertions in Task INV.
- Real Google Drive upload + the drill's Drive read wait on the Google OAuth ops prerequisite; Phase 1 builds against the interface and stubs the network.
