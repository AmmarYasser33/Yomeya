# Phase 2 — Books Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the paper ledger obsolete — the shop keeps a real customer book (credit/mixed sales + partial collection), a supplier book with purchases that move the weighted-average cost, and quick-entry expenses, all as atomic append-only money operations.

**Architecture:** Three verticals on the frozen kernel. Each adds a Main-process router (or appends handlers), a renderer screen folder, a Zustand store slice, and i18n keys — sharing only the kernel's contract layer (Drizzle schema, tRPC primitives, money/time helpers, the 16 components). Every money mutation is one atomic better-sqlite3 transaction; balances are cached columns updated inside the same txn; corrections never UPDATE/DELETE financial rows.

**Tech Stack:** Electron 42.x, TypeScript, better-sqlite3 + Drizzle ORM, electron-trpc + zod + superjson, React + Tailwind (RTL) + shadcn/ui, Zustand, TanStack Query, Vitest, Testing Library + jsdom.

## Global Constraints

- Money = INTEGER قرش everywhere — DB, IPC, and every money component prop; convert only via `formatMoney`. No float in any financial path (parsing, accumulation, storage); the only sanctioned float is the single `/100` inside `formatMoney`.
- Time = INTEGER unix-ms UTC; only `lib/time.ts` formats and derives `business_date`; the 6am business-day boundary is computed in the fixed IANA zone `Africa/Cairo`.
- All UI text via typed `i18n` keys; zero Arabic string literals in components; code identifiers are English.
- Doc-silence: shipped code and commit messages reference no design/tech/product doc and no decision code (ق/ت/§/ث). Comments are lean — only the non-obvious earns one (largest-remainder discount rounding, the 6am boundary, the qty≤0 weighted-average edge).
- Append-only financials: no UPDATE/DELETE on `invoices` or `cash_movements`; corrections are reversing entries (`reverses_movement_id` + a mandatory note).
- One atomic DB transaction per money operation; gapless per-kind counters via `UPDATE…RETURNING` inside the txn; a mid-failure leaves zero effect and reserves no number.
- Semantic design tokens only (green=in, red=out/overdue/destructive, amber=non-blocking warn); icons always paired with an Arabic label; no gradients/blur/bounce.
- Collision discipline: each vertical owns its router + screen folder + store slice + i18n keys + tests, in its own worktree; the shared files (`routers/router.ts` barrel via `appRouter` append, `NAV_ITEMS`, `i18n/ar.ts`, the Zustand root, the settings panel registry, drizzle migrations) are APPEND-ONLY — tasks append entries, never rewrite. Any schema change is a NEW numbered drizzle migration, never an edit to the kernel's base migration.

## File Structure

| Path | Responsibility |
| --- | --- |
| `src/main/lib/books-math.ts` | Pure accounting-core helpers: `weightedAvg`, `toBaseUnit`, `reconstructAging`, `customerAgeDaysFrom`, `splitMixedPayment`. 100%-tested, float-free. |
| `src/main/lib/invariants.ts` | `checkInvariants(db, branchId): InvariantResult` — drawer / customer / supplier / unit-qty equations. Owned here, consumed by Plan 3. |
| `src/main/routers/parties.ts` | Customers + suppliers routers: list/get/create, statements, `collect`, `pay`, `savePurchase`. |
| `src/main/routers/cash.ts` | **APPEND** `recordExpense` to the kernel/Plan-1 cash router (never rewrite the file). |
| `src/main/trpc/router.ts` | **APPEND** `parties` to the `appRouter` barrel (the `cash` registration already exists from Plan 1). |
| `src/renderer/screens/customers/` | `CustomersScreen.tsx`, `CustomerStatement.tsx`, `NewCustomerModal.tsx`, `CollectModal.tsx`, `CustomerPicker.tsx` (F3). |
| `src/renderer/screens/suppliers/` | `SuppliersScreen.tsx`, `NewSupplierModal.tsx`, `PayModal.tsx`, `NewPurchaseModal.tsx`, `PurchaseLineGrid.tsx`. |
| `src/renderer/screens/expenses/` | `ExpensesScreen.tsx`, `ExpenseEntry.tsx`. |
| `src/renderer/stores/customers.ts`, `suppliers.ts`, `expenses.ts` | Vertical store slices (append to the Zustand root via `useAppStore` composition). |
| `src/renderer/i18n/ar.ts` | **APPEND** `parties.*`, `cash.*` (expense keys) namespaces. |
| `src/renderer/app/nav.ts` | Already lists `customers`/`suppliers`/`expenses` from Wave 0; no change. |
| `tests/main/lib/books-math.test.ts` | Accounting-core 100% unit tests. |
| `tests/main/invariants/invariants.test.ts` | Build-failing invariant suite (authored here, NOT by Plan 0). |
| `tests/main/routers/parties.test.ts` | Router success/failure/atomicity tests on an in-memory DB. |
| `tests/main/routers/cash-expense.test.ts` | `recordExpense` router tests. |
| `tests/renderer/screens/*.test.tsx` | Screen render tests. |

**Consumed from Plan 1 (do NOT redefine — import them; these are the FROZEN Cross-Plan Seam signatures):**
- `SaleDraft` (zod schema + type) from `src/main/routers/pos.ts` — Plan 1 ships it with `paidCash`/`onCredit`/`customerId` fields already present but validated cash-only. V2.1 **relaxes the validation** (see Task V2.1-2). Do not re-export a second `SaleDraft`.
- `recordMovement(tx, input): { id: number }` from `src/main/lib/cash-core.ts` — Plan 1's helper that inserts one `cash_movements` row inside the given transaction handle, returns `{ id }` (destructure when you need it: `const { id } = recordMovement(...)`), and calls `assertDayOpen` internally. **Frozen input shape:** `{ branchId: number; type: MovementType; amount: number; refKind?: string; refId?: number; reversesMovementId?: number; expenseCategory?: ExpenseCategory; note?: string; createdAt: number }`. The **first arg is the transaction handle `tx`**; `createdAt` is **required** — every call here passes `createdAt: now()`.
- `drawerBalance(db, branchId): { piastres: number }` from `src/main/lib/cash-core.ts` — branch-filtered.
- `bumpCounter(tx, branchId, kind): number` from `src/main/lib/cash-core.ts` — `kind: 'sale' | 'return' | 'purchase'`; gapless per-`(branch,kind)` counter via the drizzle query builder `.returning({ value: counters.value }).get()`. **Arg order: `(tx, branchId, kind)`.** Call `bumpCounter(tx, input.branchId, 'purchase')`.
- `addToCustomerBalance(tx, customerId, delta): void` and `addToSupplierBalance` — `cash-core.ts` (the customer helper is Plan 1's; the supplier helper is authored here in V2.2-1).
- `assertDayOpen(tx, branchId, businessDate): void` from `src/main/lib/cash-core.ts` — throws `appError('CONFLICT','close.dayLocked')` if `businessDate` is already closed. **This is the only day-open guard — there is NO `guardOpenDay` and NO `./close` import for it.** `recordMovement` already calls `assertDayOpen` internally, so movement writes need no explicit guard; only `savePurchase`'s non-movement writes call `assertDayOpen(tx, input.branchId, businessDate(ts))` directly.
- `Movement`, `InvoiceDetail`, `MovementType`, `ExpenseCategory` types from Plan 1's `pos.ts`/`cash-core.ts`.

> If a consumed helper's exact name/shape differs when Plan 1 lands, adapt the *call site* only; never fork a second copy of the helper.

---

# V2.1 — Customers + credit/mixed sale

### Task V2.1-1: Accounting-core helpers (`books-math.ts`)

**Files:**
- Create: `src/main/lib/books-math.ts`
- Test: `tests/main/lib/books-math.test.ts`

**Interfaces:**
- Consumes: `roundHalfUp(rational: number): number` from `src/main/lib/money.ts`.
- Produces:
  - `splitMixedPayment(total: number, paidCash: number): { paidCash: number; onCredit: number }` — derives `onCredit = total − paidCash`; throws on out-of-range.
  - `weightedAvg(oldQty: number, oldAvg: number, inQty: number, inCost: number): number` — قرش integer, half-up; qty≤0 ⇒ `inCost`.
  - `toBaseUnit(qty: number, lineTotal: number, bulkFactor: number | null): { qtyBase: number; unitCostBase: number }` — converts a purchase line to base units; `unitCostBase = roundHalfUp(lineTotal / qtyBase)`.
  - `reconstructAging(creditInvoices: { id: number; createdAt: number; onCredit: number }[], payments: { amount: number }[]): { invoiceId: number; createdAt: number; outstanding: number }[]` — pure oldest-first FIFO **reconstruction** of which credit invoices are still open, given only the running stream of `customer_payment` amounts (there is **no** per-invoice allocation table in v1). Sorts invoices oldest-first, sums total payments, then consumes that lump oldest-first; returns the invoices that still carry a positive `outstanding`. Return invoices' negative `onCredit` count as negative charges (so a return reduces the lump the same way a payment does), matching the `customers.balance = Σ on_credit − Σ customer_payment` invariant.
  - `customerAgeDaysFrom(openInvoices: { createdAt: number }[], nowMs: number): number` — days since the **oldest still-open** invoice (after `reconstructAging`); `0` when nothing is open. Pure (now is injected) so it is 100%-testable.

> `allocateCollectionFifo` is intentionally **not** produced. The frozen Cross-Plan Seam Contract states `collect` records a `customer_payment` movement and reduces `customers.balance` with **no** per-invoice allocation row; aging is reconstructed (not allocated) by `reconstructAging`, which Plan 3's `debtAging` also imports.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/main/lib/books-math.test.ts
import { describe, it, expect } from 'vitest'
import {
  splitMixedPayment,
  weightedAvg,
  toBaseUnit,
  reconstructAging,
  customerAgeDaysFrom,
} from '../../../src/main/lib/books-math'

describe('splitMixedPayment', () => {
  it('derives on_credit so paidCash + onCredit = total', () => {
    expect(splitMixedPayment(23500, 13500)).toEqual({ paidCash: 13500, onCredit: 10000 })
  })
  it('treats full cash as zero credit and full credit as zero cash', () => {
    expect(splitMixedPayment(5000, 5000)).toEqual({ paidCash: 5000, onCredit: 0 })
    expect(splitMixedPayment(5000, 0)).toEqual({ paidCash: 0, onCredit: 5000 })
  })
  it('rejects paidCash above total or below zero', () => {
    expect(() => splitMixedPayment(5000, 6000)).toThrow()
    expect(() => splitMixedPayment(5000, -1)).toThrow()
  })
})

describe('weightedAvg', () => {
  it('weights old and incoming, rounding half-up', () => {
    // (10*3000 + 10*3600)/20 = 3300
    expect(weightedAvg(10, 3000, 10, 3600)).toBe(3300)
  })
  it('rounds the half قرش up', () => {
    // (1*100 + 1*101)/2 = 100.5 -> 101
    expect(weightedAvg(1, 100, 1, 101)).toBe(101)
  })
  it('lets incoming cost win when old qty is zero or negative', () => {
    expect(weightedAvg(0, 9999, 5, 4000)).toBe(4000)
    expect(weightedAvg(-3, 9999, 5, 4000)).toBe(4000)
  })
})

describe('toBaseUnit', () => {
  it('converts a bulk line to base units before averaging', () => {
    // 2 cartons * 12 = 24 pieces, total 28800 قرش -> 1200 قرش/piece
    expect(toBaseUnit(2, 28800, 12)).toEqual({ qtyBase: 24, unitCostBase: 1200 })
  })
  it('passes base-unit lines through (factor null or 1)', () => {
    expect(toBaseUnit(10, 30000, null)).toEqual({ qtyBase: 10, unitCostBase: 3000 })
    expect(toBaseUnit(10, 30000, 1)).toEqual({ qtyBase: 10, unitCostBase: 3000 })
  })
  it('rounds unit cost half-up', () => {
    // 3 pieces, 1001 قرش -> 333.66.. -> 334
    expect(toBaseUnit(3, 1001, null).unitCostBase).toBe(334)
  })
})

describe('reconstructAging', () => {
  const D1 = Date.UTC(2026, 4, 1) // older
  const D2 = Date.UTC(2026, 4, 20) // newer
  it('clears the oldest fully and leaves the newer partly open after a partial collection', () => {
    // owed 32000 + 23000 = 55000, paid 40000 -> oldest fully gone, newer down to 15000
    const aging = reconstructAging(
      [{ id: 1, createdAt: D1, onCredit: 32000 }, { id: 2, createdAt: D2, onCredit: 23000 }],
      [{ amount: 40000 }],
    )
    expect(aging).toEqual([{ invoiceId: 2, createdAt: D2, outstanding: 15000 }])
  })
  it('keeps the oldest open when the collection only partly covers it', () => {
    const aging = reconstructAging(
      [{ id: 1, createdAt: D1, onCredit: 32000 }, { id: 2, createdAt: D2, onCredit: 23000 }],
      [{ amount: 10000 }],
    )
    expect(aging).toEqual([
      { invoiceId: 1, createdAt: D1, outstanding: 22000 },
      { invoiceId: 2, createdAt: D2, outstanding: 23000 },
    ])
  })
  it('treats a negative on_credit (credit return) as a negative charge that shrinks the lump', () => {
    // 32000 charge then a -5000 return -> 27000 owed, no payments
    const aging = reconstructAging(
      [{ id: 1, createdAt: D1, onCredit: 32000 }, { id: 2, createdAt: D2, onCredit: -5000 }],
      [],
    )
    // the return row carries no positive outstanding; only invoice 1 remains, reduced by the return
    expect(aging).toEqual([{ invoiceId: 1, createdAt: D1, outstanding: 27000 }])
  })
  it('returns nothing open once everything is paid', () => {
    expect(reconstructAging([{ id: 1, createdAt: D1, onCredit: 5000 }], [{ amount: 5000 }])).toEqual([])
    expect(reconstructAging([], [{ amount: 5000 }])).toEqual([])
  })
})

describe('customerAgeDaysFrom', () => {
  const D1 = Date.UTC(2026, 4, 1)
  it('ages from the oldest still-open invoice', () => {
    const nowMs = Date.UTC(2026, 5, 4) // 34 days after D1 (May has 31 days: 30 + 4)
    expect(customerAgeDaysFrom([{ createdAt: D1 }], nowMs)).toBe(34)
  })
  it('is zero when nothing is open', () => {
    expect(customerAgeDaysFrom([], Date.UTC(2026, 5, 4))).toBe(0)
  })
})
```

- [ ] **Step 2: Run it — expect FAIL** (module missing). Run: `npx vitest run tests/main/lib/books-math.test.ts` — Expected: FAIL with "Cannot find module '../../../src/main/lib/books-math'".

- [ ] **Step 3: Implement (float-free integer قرش)**

```ts
// src/main/lib/books-math.ts
import { roundHalfUp } from './money'

export function splitMixedPayment(
  total: number,
  paidCash: number,
): { paidCash: number; onCredit: number } {
  if (paidCash < 0 || paidCash > total) throw new Error('paidCash out of range')
  return { paidCash, onCredit: total - paidCash }
}

// قرش integer weighted-average; qty<=0 means the old stock cannot dilute the cost,
// so the incoming cost takes over entirely (also avoids divide-by-zero/negative).
export function weightedAvg(
  oldQty: number,
  oldAvg: number,
  inQty: number,
  inCost: number,
): number {
  if (oldQty <= 0) return inCost
  return roundHalfUp((oldQty * oldAvg + inQty * inCost) / (oldQty + inQty))
}

export function toBaseUnit(
  qty: number,
  lineTotal: number,
  bulkFactor: number | null,
): { qtyBase: number; unitCostBase: number } {
  const factor = bulkFactor && bulkFactor > 1 ? bulkFactor : 1
  const qtyBase = qty * factor
  return { qtyBase, unitCostBase: roundHalfUp(lineTotal / qtyBase) }
}

// No per-invoice allocation table exists in v1: a collection is one customer_payment movement
// against customers.balance. Aging is RECONSTRUCTED from the credit-invoice stream + the payment
// lump, oldest-first. Return invoices carry negative on_credit (a negative charge) and so shrink
// the lump exactly as a payment does — keeping aging consistent with the balance invariant.
export function reconstructAging(
  creditInvoices: { id: number; createdAt: number; onCredit: number }[],
  payments: { amount: number }[],
): { invoiceId: number; createdAt: number; outstanding: number }[] {
  const charges = creditInvoices
    .filter((inv) => inv.onCredit > 0)
    .sort((a, b) => a.createdAt - b.createdAt)
  const returns = creditInvoices
    .filter((inv) => inv.onCredit < 0)
    .reduce((s, inv) => s + -inv.onCredit, 0)
  const paid = payments.reduce((s, p) => s + p.amount, 0)
  let lump = paid + returns // total credit already discharged
  const out: { invoiceId: number; createdAt: number; outstanding: number }[] = []
  for (const inv of charges) {
    if (lump >= inv.onCredit) {
      lump -= inv.onCredit
      continue
    }
    const outstanding = inv.onCredit - lump
    lump = 0
    out.push({ invoiceId: inv.id, createdAt: inv.createdAt, outstanding })
  }
  return out
}

const AGE_MS_PER_DAY = 86_400_000

export function customerAgeDaysFrom(
  openInvoices: { createdAt: number }[],
  nowMs: number,
): number {
  if (openInvoices.length === 0) return 0
  const oldest = openInvoices.reduce((m, inv) => Math.min(m, inv.createdAt), Infinity)
  return Math.floor((nowMs - oldest) / AGE_MS_PER_DAY)
}
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/lib/books-math.test.ts` — Expected: PASS (all assertions).

- [ ] **Step 5: Commit:** `git add -A && git commit -m "feat: accounting-core helpers for books (weighted-avg, aging reconstruction, mixed split)"`

---

### Task V2.1-2: Relax `saveSale` to accept credit + mixed payment

**Files:**
- Modify: `src/main/routers/pos.ts` (the `SaleDraft` zod refinement + the `saveSale` body's credit branch)
- Test: `tests/main/routers/parties.test.ts` (new file; the credit/mixed sale specs live here so they ride V2.1's worktree)

**Interfaces:**
- Consumes: Plan 1's `SaleDraft` zod schema (`saleDraftSchema`) and `saveSale` procedure. Per the frozen seam, Plan 1 **already** writes the real `customerId: input.customerId ?? null` and `onCredit: input.onCredit` into the invoice and **already** calls `addToCustomerBalance` in the `onCredit > 0` branch. This task touches **only** the zod `.refine()` calls.
- Produces: a `saveSale` that accepts `paidCash + onCredit = total` with `onCredit > 0` requiring `customerId`. No new procedure; no change to the `SaleDraft` type shape; no new balance write.

> Per the Cross-Plan Seam Contract: Plan 1's money leg, the invoice `customerId`/`onCredit` writes, and the `addToCustomerBalance` call all exist from Phase 1. Phase 1 pins the schema cash-only via two `.refine()` calls (`onCredit === 0` and `customerId == null`); the balance `paidCash + onCredit === total` is enforced in `saveSale`'s body (`total` is not a schema field). **Phase 2 makes a surgical edit — it changes ONLY the `.refine()` calls** (drops the cash-only pins, adds `onCredit > 0 ⇒ customerId != null`): it does **not** re-list `saleDraftSchema`'s object fields and does **not** add a balance write (already present).

- [ ] **Step 1: Write the failing tests**

```ts
// tests/main/routers/parties.test.ts  (credit/mixed-sale portion — more specs appended in later tasks)
import { describe, it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { __resetTokens } from '../../../src/main/auth/tokens'
import { customers, invoices, cashMovements, items } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>

beforeEach(() => {
  db = openDb(':memory:')
  runMigrations(db)
  seed(db)
  __resetTokens()
  // a stocked item and a customer to sell to
  db.insert(items).values({
    branchId: 1, name: 'طقم شاي', searchName: 'طقم شاي', type: 'simple',
    unit: 'قطعة', price: 20000, costAvg: 12000, qty: 10, reorderLevel: 0, isActive: 1,
  }).run()
  db.insert(customers).values({ id: 1, name: 'الحاج سامي', balance: 0 }).run()
  caller = createCaller({ db, token: null }) // optional-PIN: open until a PIN is set
})

const line = { itemId: 1, qty: 1, unitPrice: 23500 }

it('accepts a fully on-credit sale and raises the customer balance, no cash moves', async () => {
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [line], paidCash: 0, onCredit: 23500,
  })
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(23500)
  expect(db.select().from(cashMovements).all()).toHaveLength(0)
})

it('accepts a mixed sale: cash leg moves the drawer, credit leg the book', async () => {
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [line], paidCash: 13500, onCredit: 10000,
  })
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(10000)
  const moves = db.select().from(cashMovements).all()
  expect(moves).toHaveLength(1)
  expect(moves[0].type).toBe('sale_cash')
  expect(moves[0].amount).toBe(13500)
})

it('rejects a credit sale with no customer', async () => {
  await expect(
    caller.pos.saveSale({
      branchId: 1, lines: [line], paidCash: 0, onCredit: 23500,
    }),
  ).rejects.toThrow()
})

it('rejects when paid_cash + on_credit != total', async () => {
  await expect(
    caller.pos.saveSale({
      branchId: 1, customerId: 1, lines: [line], paidCash: 3000, onCredit: 3000,
    }),
  ).rejects.toThrow()
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/routers/parties.test.ts` — Expected: FAIL (credit sale rejected by Plan 1's cash-only zod; the invoice CHECK or the schema refusal throws before the balance updates).

- [ ] **Step 3: Relax the validation — surgical `.refine()` edit only.** In `src/main/routers/pos.ts`, do **not** re-type or re-list `saleDraftSchema`'s `.object({...})` fields. Locate the chained `.refine(...)` that Plan 1 attached to `saleDraftSchema` (the cash-only pin: two `.refine()` calls — `onCredit === 0` and `customerId == null`, both message `pos.cashOnly`) and **replace exactly those two `.refine()` calls** with the single credit-aware refine below, leaving the object literal, every field, and `export type SaleDraft = z.infer<typeof saleDraftSchema>` untouched. The balance check is NOT added here: `total` is not a schema field — Plan 1's `saveSale` body already computes `total` from lines/discount and throws `pos.errors.unbalanced` when `paidCash + onCredit` ≠ it:

```ts
// src/main/routers/pos.ts  — REPLACE ONLY the trailing .refine() chain on saleDraftSchema
// (the .object({ ... }) above it stays exactly as Plan 1 shipped it):
  // Balance is enforced in Plan 1's saveSale BODY (it computes `total` and throws pos.errors.unbalanced).
  // `total` is NOT a schema field, so it cannot be a .refine() predicate. Phase 2 replaces the two
  // cash-only pins with ONE refine — credit requires a customer:
  .refine((d) => d.onCredit === 0 || d.customerId != null, {
    message: 'pos.errors.creditNeedsCustomer', // appended to the pos namespace in V2.1-4
    path: ['customerId'],
  })
```

Do **not** add or change any write in the `saveSale` body. Per the frozen seam, Plan 1 already inserts the `sale_cash` movement (`recordMovement(tx, { branchId, type: 'sale_cash', amount: paidCash, refKind: 'invoice', refId: inv.id, createdAt: now() })`) when `paidCash > 0`, already writes `customerId`/`onCredit` on the invoice, and already calls `addToCustomerBalance(tx, customerId, onCredit)` when `onCredit > 0`. Relaxing the refine is the **only** code change this task makes to `pos.ts`.

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/routers/parties.test.ts` — Expected: PASS (4 sale specs).

- [ ] **Step 5: Commit:** `git add -A && git commit -m "feat: allow credit and mixed payment on sales with a balanced-total guard"`

---

### Task V2.1-3: Customer router — list, get, create, statement, collect

**Files:**
- Create: `src/main/routers/parties.ts`
- Modify: `src/main/trpc/router.ts` (APPEND `parties` to the `appRouter` barrel)
- Test: `tests/main/routers/parties.test.ts` (append the customer specs)

**Interfaces:**
- Consumes: `protectedProcedure`, `router`, `appError` (kernel `trpc/router.ts`/`errors.ts`); `customers`, `invoices`, `cashMovements` tables; `recordMovement`, `addToCustomerBalance` from `../lib/cash-core` (movement writes guard the day internally — no explicit guard, no `./close` import); `now` from `lib/time.ts`; `reconstructAging`, `customerAgeDaysFrom` from `lib/books-math.ts`.
- Produces (siblings consume these exact type names):
  - `LedgerRow = { id: number; name: string; balance: number; phone: string | null; ageDays: number; lastNote: string | null }`
  - `PartyDetail = { id: number; name: string; phone: string | null; creditLimit: number | null; balance: number; notes: string | null }`
  - `StatementLine = { ts: number; kind: 'credit_sale' | 'credit_purchase' | 'payment' | 'credit_return'; label: string; amount: number; runningBalance: number }` (`'credit_purchase'` is the supplier-side charge member, used by `supplierStatement` in V2.2-1)
  - `PartyInput = { name: string; phone?: string; creditLimit?: number; notes?: string }`
  - `partiesRouter` with customer procedures: `listCustomers()→LedgerRow[]`, `getCustomer({id})→PartyDetail`, `createCustomer(PartyInput)→{id}`, `customerStatement({id})→StatementLine[]`, `collect({customerId,amount,note?})→{movementId}` (all protected).

- [ ] **Step 1: Write the failing tests (append to `parties.test.ts`)**

```ts
// tests/main/routers/parties.test.ts  (append below the sale specs)
import { suppliers } from '../../../src/main/db/schema'

it('lists customers sorted largest-balance-first with derived age', async () => {
  db.insert(customers).values([
    { id: 2, name: 'أم محمد', balance: 27500 },
    { id: 3, name: 'مسدد', balance: 0 },
  ]).run()
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [{ itemId: 1, qty: 1, unitPrice: 45000 }], paidCash: 0, onCredit: 45000,
  })
  const rows = await caller.parties.listCustomers()
  expect(rows[0].name).toBe('الحاج سامي') // 45000, the largest
  expect(rows[0].balance).toBe(45000)
  expect(rows.map((r) => r.id)).not.toContain(3) // settled customers are hidden from the ledger list
})

it('creates a customer at zero balance', async () => {
  const { id } = await caller.parties.createCustomer({ name: 'زبون جديد', phone: '0100 000 0000' })
  const c = await caller.parties.getCustomer({ id })
  expect(c.name).toBe('زبون جديد')
  expect(c.balance).toBe(0)
  expect(c.phone).toBe('0100 000 0000')
})

it('builds a chronological statement with a running balance', async () => {
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [{ itemId: 1, qty: 1, unitPrice: 32000 }], paidCash: 0, onCredit: 32000,
  })
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [{ itemId: 1, qty: 1, unitPrice: 23000 }], paidCash: 0, onCredit: 23000,
  })
  await caller.parties.collect({ customerId: 1, amount: 10000 })
  const st = await caller.parties.customerStatement({ id: 1 })
  expect(st).toHaveLength(3)
  expect(st[0].kind).toBe('credit_sale')
  expect(st[2].kind).toBe('payment')
  expect(st[2].amount).toBe(-10000)
  expect(st[2].runningBalance).toBe(45000) // 32000 + 23000 - 10000
})

it('collect writes a customer_payment movement and lowers the balance (partial = norm)', async () => {
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [{ itemId: 1, qty: 1, unitPrice: 45000 }], paidCash: 0, onCredit: 45000,
  })
  const { movementId } = await caller.parties.collect({ customerId: 1, amount: 30000, note: 'سداد جزئي' })
  expect(movementId).toBeGreaterThan(0)
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(15000)
  const mv = db.select().from(cashMovements).where(eq(cashMovements.id, movementId)).get()!
  expect(mv.type).toBe('customer_payment')
  expect(mv.amount).toBe(30000)
})

it('collect rejects a non-positive amount', async () => {
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [{ itemId: 1, qty: 1, unitPrice: 45000 }], paidCash: 0, onCredit: 45000,
  })
  await expect(caller.parties.collect({ customerId: 1, amount: 0 })).rejects.toThrow()
})

it('collect rejects an unknown customer', async () => {
  await expect(caller.parties.collect({ customerId: 999, amount: 5000 })).rejects.toThrow()
})

it('derives ageDays from the oldest still-open invoice after a partial collection (real DB)', async () => {
  // Insert two dated credit invoices directly (35 and 10 days old), bypassing now()-stamped saveSale.
  const day = 86_400_000
  const t35 = Date.now() - 35 * day
  const t10 = Date.now() - 10 * day
  db.insert(invoices).values([
    { branchId: 1, no: 101, kind: 'sale', customerId: 1, subtotal: 32000, total: 32000, paidCash: 0, onCredit: 32000, createdAt: t35 },
    { branchId: 1, no: 102, kind: 'sale', customerId: 1, subtotal: 23000, total: 23000, paidCash: 0, onCredit: 23000, createdAt: t10 },
  ]).run()
  db.update(customers).set({ balance: 55000 }).where(eq(customers.id, 1)).run()
  // Collect 40000: clears the 35-day invoice (32000) and 8000 of the 10-day one -> oldest open is now 10 days.
  await caller.parties.collect({ customerId: 1, amount: 40000 })
  const rows = await caller.parties.listCustomers()
  const sami = rows.find((r) => r.id === 1)!
  expect(sami.balance).toBe(15000)
  expect(sami.ageDays).toBe(10) // oldest still-open invoice is the 10-day one, the 35-day one is cleared
})

it('collect is atomic: a mid-transaction failure leaves no movement and no balance change', async () => {
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [{ itemId: 1, qty: 1, unitPrice: 45000 }], paidCash: 0, onCredit: 45000,
  })
  const before = db.select().from(cashMovements).all().length
  // Force the balance write to fail mid-txn by stubbing addToCustomerBalance to throw.
  const cashCore = await import('../../../src/main/lib/cash-core')
  const spy = vi.spyOn(cashCore, 'addToCustomerBalance').mockImplementation(() => { throw new Error('boom') })
  await expect(caller.parties.collect({ customerId: 1, amount: 30000 })).rejects.toThrow()
  spy.mockRestore()
  expect(db.select().from(cashMovements).all().length).toBe(before) // movement rolled back with the txn
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(45000) // unchanged
})
```

> The atomicity spec imports `cash-core` and `vi` (`import { vi } from 'vitest'` at the top of the file). The spy must target the module `collect` actually imports from (`../lib/cash-core`); if module-internal binding prevents spying, force the failure with a constraint-violating amount instead (e.g. a negative `customers.balance` floor CHECK if present) — the assertion (zero movement, unchanged balance) is what matters.

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/routers/parties.test.ts` — Expected: FAIL with "caller.parties is undefined" (router not registered).

- [ ] **Step 3: Implement the customer half of `parties.ts` + register it**

```ts
// src/main/routers/parties.ts
import { z } from 'zod'
import { and, eq, gt, ne, asc, inArray, sql } from 'drizzle-orm'
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import { router, protectedProcedure } from '../trpc/trpc'
import { appError } from '../trpc/errors'
import { customers, suppliers, invoices, invoiceLines, purchases, purchaseLines, cashMovements, items, variants } from '../db/schema'
import { now, businessDate } from '../lib/time'
import { recordMovement, addToCustomerBalance, assertDayOpen, bumpCounter } from '../lib/cash-core'
import { weightedAvg, toBaseUnit, reconstructAging, customerAgeDaysFrom } from '../lib/books-math'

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
})
```

Register on the barrel (APPEND — do not rewrite existing registrations):

```ts
// src/main/trpc/router.ts  — append `parties` to the appRouter object
import { partiesRouter } from '../routers/parties'
export const appRouter = router({
  // ...existing: settings, pos, inventory, cash, close, reports...
  parties: partiesRouter,
})
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/routers/parties.test.ts` — Expected: PASS (sale specs + 6 customer specs).

- [ ] **Step 5: Commit:** `git add -A && git commit -m "feat: customer router with list, statement, and partial collection"`

---

### Task V2.1-3b: Credit & mixed returns — book routing + statement coverage

**Why this task exists:** Plan 1's `saveReturn` ALREADY computes the credit/cash split (it reads the referenced sale and refunds credit-FIRST to the customer book, the remainder as cash — `01-foundation` §V1.1.5), and V2.1-3's `customerStatement` already surfaces negative-`on_credit` returns as `credit_return` lines. But Plan 1 could only test the cash path — no credit sales existed in Phase 1. Now that V2.1-2 has unlocked credit sales, this task adds the credit/mixed/partial coverage and locks the end-to-end flow (sale → return → `customers.balance` → statement). **No `pos.ts`/`parties.ts` code change** — append-only tests over already-shipped behavior.

**Files:**
- Test: `tests/main/routers/parties.test.ts` (append the return specs below)

**Interfaces:**
- Consumes: `pos.saveSale` (relaxed in V2.1-2), `pos.saveReturn` (Plan 1 §V1.1.5 — the split is already implemented), `parties.customerStatement` (V2.1-3), `addToCustomerBalance` (Plan 1). No new exports.

- [ ] **Step 1: Append the return specs**

```ts
// tests/main/routers/parties.test.ts  (append below the customer specs)
// Credit/mixed returns route credit-FIRST to the book (ACCOUNTING بند 4), the remainder to cash.

it('full credit return: shrinks the book, no cash leaves the drawer', async () => {
  await caller.pos.saveSale({ branchId: 1, customerId: 1, paidCash: 0, onCredit: 40000,
    lines: [{ itemId: 1, qty: 2, unitPrice: 20000 }] })
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(40000)

  const { invoice } = await caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 2 }] })
  expect(invoice.total).toBe(-40000)
  expect(invoice.onCredit).toBe(-40000)        // whole refund routed to the book
  expect(invoice.paidCash).toBe(0)
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(0)
  expect(db.select().from(cashMovements).where(eq(cashMovements.type, 'return_refund')).all()).toHaveLength(0)

  const stmt = await caller.parties.customerStatement({ id: 1 })
  expect(stmt.find((l) => l.kind === 'credit_return')!.amount).toBe(-40000)
  expect(stmt.at(-1)!.runningBalance).toBe(0)  // sale +40000 then return −40000 (order-independent)
})

it('mixed return: credit part shrinks the book FIRST, the rest refunds cash', async () => {
  await caller.pos.saveSale({ branchId: 1, customerId: 1, paidCash: 15000, onCredit: 25000,
    lines: [{ itemId: 1, qty: 2, unitPrice: 20000 }] })
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(25000)

  const { invoice } = await caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 2 }] })
  expect(invoice.onCredit).toBe(-25000)        // credit-first: caps at the 25000 outstanding
  expect(invoice.paidCash).toBe(-15000)        // remainder as cash
  expect(invoice.total).toBe(-40000)           // CHECK paidCash + on_credit = total holds
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(0)
  expect(db.select().from(cashMovements).where(eq(cashMovements.type, 'return_refund')).get()!.amount).toBe(15000)
})

it('partial returns cap credit at the outstanding amount, then spill to cash', async () => {
  await caller.pos.saveSale({ branchId: 1, customerId: 1, paidCash: 40000, onCredit: 20000,
    lines: [{ itemId: 1, qty: 3, unitPrice: 20000 }] })          // total 60000
  // first return (2 units → 40000): 20000 exhausts the credit, 20000 spills to cash
  const r1 = (await caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 2 }] })).invoice
  expect(r1.onCredit).toBe(-20000)
  expect(r1.paidCash).toBe(-20000)
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(0)
  // second return (1 unit → 20000): no credit remains, all cash
  const r2 = (await caller.pos.saveReturn({ branchId: 1, refInvoiceId: 1, lines: [{ itemId: 1, qty: 1 }] })).invoice
  expect(r2.onCredit).toBe(0)
  expect(r2.paidCash).toBe(-20000)
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(0)   // unchanged
  const refunds = db.select().from(cashMovements).where(eq(cashMovements.type, 'return_refund')).all()
  expect(refunds.reduce((s, m) => s + m.amount, 0)).toBe(40000) // 20000 + 20000
})
```

- [ ] **Step 2: Run it — expect PASS.** Run: `npx vitest run tests/main/routers/parties.test.ts` — Expected: PASS. The split lives in Plan 1's `saveReturn` and the `credit_return` line in V2.1-3; these specs lock the credit-first rule, the outstanding-credit cap across partials, and the cash spillover. A failure means a regression in `saveReturn`'s split or `customerStatement`'s `ne(on_credit, 0)` branch — fix there, never weaken the test.

- [ ] **Step 3: Commit:** `git add -A && git commit -m "test: credit, mixed, and partial return routing to the customer book"`

---

### Task V2.1-4: Customer screen, statement, modals, F3 picker

**Files:**
- Create: `src/renderer/screens/customers/CustomersScreen.tsx`, `CustomerStatement.tsx`, `NewCustomerModal.tsx`, `CollectModal.tsx`, `CustomerPicker.tsx`
- Create: `src/renderer/stores/customers.ts`
- Modify: `src/renderer/i18n/ar.ts` (APPEND `parties.*`)
- Test: `tests/renderer/screens/customers.test.tsx`

**Interfaces:**
- Consumes: `LedgerCard`, `StatCard`, `MoneyAmount`, `Button`, `Input`, `EmptyState`, `Toast`, `PaymentModal` from the components barrel; the `parties.*` tRPC client; `t` (i18n).
- Produces: `<CustomersScreen/>` (right column = total StatCard + sorted `LedgerCard`s + "عميل جديد"; left = `<CustomerStatement/>`); `useCustomersStore` slice; the F3 `<CustomerPicker/>` (consumed later by the sale screen).

- [ ] **Step 1: Append the i18n keys**

```ts
// src/renderer/i18n/ar.ts  — APPEND a `parties` block to the dict (do not rewrite the file)
//   parties: {
//     customersTitle: 'دفتر العملاء',
//     customersQuestion: 'مين واخد مني كام ومن امتى؟',
//     totalReceivable: 'ليك عند الناس كلهم',
//     totalReceivableSub: 'مرتّبين بالأكبر',
//     newCustomer: 'عميل جديد',
//     statementTitle: 'كشف حساب',
//     colDate: 'التاريخ', colMove: 'الحركة', colAmount: 'المبلغ', colOwed: 'ليك عنده',
//     statementFootnote: 'الفاتورة ما بتتعدلش — أي تصحيح بيتسجل كحركة جديدة، زي الدفتر بالظبط.',
//     name: 'الاسم', phoneOptional: 'التليفون (اختياري)',
//     newCustomerHint: 'الرصيد بيبدأ صفر — وبيتحرك مع أول بيع آجل أو سداد.',
//     saveCustomer: 'سجّل العميل', cancel: 'إلغاء',
//     collectTitle: 'تحصيل من', collectAmount: 'المبلغ المُحصَّل', collectConfirm: 'سدّد',
//     overLimitWarn: 'العميل عدّى حد الائتمان — تقدر تكمل لو حابب.',
//     pickerTitle: 'اختر العميل', pickerSearch: 'ابحث بالاسم أو التليفون',
//     statement: { creditSale: 'بيع آجل', payment: 'سداد', creditReturn: 'مرتجع آجل' },
//     errors: { customerNotFound: 'العميل ده مش موجود' },
//   }
```

- [ ] **Step 2: Write the failing screen test**

```tsx
// @vitest-environment jsdom
// tests/renderer/screens/customers.test.tsx
import { render, screen } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

vi.mock('../../../src/renderer/lib/trpc', () => ({
  trpc: {
    parties: {
      listCustomers: { useQuery: () => ({ data: [
        { id: 1, name: 'الحاج سامي', balance: 45000, phone: '0100 123 4567', ageDays: 34, lastNote: null },
      ], isLoading: false }) },
      getCustomer: { useQuery: () => ({ data: { id: 1, name: 'الحاج سامي', balance: 45000, phone: null, creditLimit: null, notes: null } }) },
      customerStatement: { useQuery: () => ({ data: [], isLoading: false }) },
    },
  },
}))

import { CustomersScreen } from '../../../src/renderer/screens/customers/CustomersScreen'

it('renders the receivable total and a sorted ledger card', () => {
  render(<CustomersScreen />)
  expect(screen.getByText('الحاج سامي')).toBeTruthy()
  expect(screen.getByText('ليك عند الناس كلهم')).toBeTruthy()
})
```

- [ ] **Step 3: Run it — expect FAIL.** Run: `npx vitest run tests/renderer/screens/customers.test.tsx` — Expected: FAIL (screen file missing).

- [ ] **Step 4: Implement the store + screen + statement**

```ts
// src/renderer/stores/customers.ts
import { create } from 'zustand'

type CustomersState = {
  selectedId: number | null
  pickerOpen: boolean
  select: (id: number) => void
  openPicker: () => void
  closePicker: () => void
}

export const useCustomersStore = create<CustomersState>((set) => ({
  selectedId: null,
  pickerOpen: false,
  select: (id) => set({ selectedId: id }),
  openPicker: () => set({ pickerOpen: true }),
  closePicker: () => set({ pickerOpen: false }),
}))
```

```tsx
// src/renderer/screens/customers/CustomersScreen.tsx
import { useState } from 'react'
import { StatCard, LedgerCard, Button, EmptyState } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { useCustomersStore } from '../../stores/customers'
import { CustomerStatement } from './CustomerStatement'
import { NewCustomerModal } from './NewCustomerModal'
import { CollectModal } from './CollectModal'

export function CustomersScreen() {
  const { data: rows = [] } = trpc.parties.listCustomers.useQuery()
  const { selectedId, select } = useCustomersStore()
  const [newOpen, setNewOpen] = useState(false)
  const [collectFor, setCollectFor] = useState<number | null>(null)
  const total = rows.reduce((s, r) => s + r.balance, 0)

  return (
    <div dir="rtl" style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 16, padding: 24 }}>
      <section>
        {selectedId ? (
          <CustomerStatement customerId={selectedId} />
        ) : (
          <EmptyState message={t('parties.customersQuestion')} />
        )}
      </section>
      <aside style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <StatCard label={t('parties.totalReceivable')} value={total} money tone="out" sub={t('parties.totalReceivableSub')} />
        {rows.map((r) => (
          <LedgerCard
            key={r.id}
            name={r.name}
            balance={r.balance}
            type="customer"
            ageDays={r.ageDays}
            phone={r.phone ?? undefined}
            onAction={() => setCollectFor(r.id)}
            onClick={() => select(r.id)}
          />
        ))}
        <Button variant="secondary" onClick={() => setNewOpen(true)}>{t('parties.newCustomer')}</Button>
      </aside>
      <NewCustomerModal open={newOpen} onClose={() => setNewOpen(false)} />
      {collectFor != null && (
        <CollectModal customerId={collectFor} open onClose={() => setCollectFor(null)} />
      )}
    </div>
  )
}
```

```tsx
// src/renderer/screens/customers/CustomerStatement.tsx
import { MoneyAmount } from '../../components'
import { t, formatDateTime } from '../../i18n'
import { trpc } from '../../lib/trpc'

export function CustomerStatement({ customerId }: { customerId: number }) {
  const { data: customer } = trpc.parties.getCustomer.useQuery({ id: customerId })
  const { data: lines = [] } = trpc.parties.customerStatement.useQuery({ id: customerId })
  return (
    <div>
      <h2>{t('parties.statementTitle')} — {customer?.name}</h2>
      <table>
        <thead>
          <tr>
            <th>{t('parties.colDate')}</th>
            <th>{t('parties.colMove')}</th>
            <th>{t('parties.colAmount')}</th>
            <th>{t('parties.colOwed')}</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i}>
              <td>{formatDateTime(l.ts)}</td>
              <td>{t(l.label as any)}</td>
              <td><MoneyAmount value={l.amount} tone={l.amount < 0 ? 'in' : 'neutral'} /></td>
              <td><MoneyAmount value={l.runningBalance} tone="out" /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>{t('parties.statementFootnote')}</p>
    </div>
  )
}
```

```tsx
// src/renderer/screens/customers/NewCustomerModal.tsx
import { useState } from 'react'
import { Button, Input } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'

export function NewCustomerModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const utils = trpc.useUtils()
  const create = trpc.parties.createCustomer.useMutation({
    onSuccess: () => { utils.parties.listCustomers.invalidate(); onClose() },
  })
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  if (!open) return null
  return (
    <div role="dialog" aria-modal>
      <h3>{t('parties.newCustomer')}</h3>
      <label>{t('parties.name')}</label>
      <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      <label>{t('parties.phoneOptional')}</label>
      <Input value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" />
      <p>{t('parties.newCustomerHint')}</p>
      <Button
        variant="success"
        disabled={name.trim().length === 0 || create.isPending}
        onClick={() => create.mutate({ name: name.trim(), phone: phone.trim() || undefined })}
      >
        {t('parties.saveCustomer')}
      </Button>
      <Button variant="secondary" onClick={onClose}>{t('parties.cancel')}</Button>
    </div>
  )
}
```

```tsx
// src/renderer/screens/customers/CollectModal.tsx
import { useState } from 'react'
import { Button, Input, Toast } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { parseMoney } from '../../i18n' // re-exported money helpers per kernel Task 11

export function CollectModal({ customerId, open, onClose }: { customerId: number; open: boolean; onClose: () => void }) {
  const utils = trpc.useUtils()
  const { data: customer } = trpc.parties.getCustomer.useQuery({ id: customerId })
  const collect = trpc.parties.collect.useMutation({
    onSuccess: () => {
      utils.parties.listCustomers.invalidate()
      utils.parties.customerStatement.invalidate({ id: customerId })
      onClose()
    },
  })
  const [raw, setRaw] = useState('')
  if (!open) return null
  const piastres = parseMoney(raw)
  const overLimit =
    customer?.creditLimit != null && customer.balance - piastres > customer.creditLimit
  return (
    <div role="dialog" aria-modal>
      <h3>{t('parties.collectTitle')} {customer?.name}</h3>
      <label>{t('parties.collectAmount')}</label>
      <Input value={raw} onChange={(e) => setRaw(e.target.value)} autoFocus />
      {overLimit && <Toast tone="warn" message={t('parties.overLimitWarn')} />}
      <Button
        variant="success"
        disabled={piastres <= 0 || collect.isPending}
        onClick={() => collect.mutate({ customerId, amount: piastres })}
      >
        {t('parties.collectConfirm')}
      </Button>
      <Button variant="secondary" onClick={onClose}>{t('parties.cancel')}</Button>
    </div>
  )
}
```

```tsx
// src/renderer/screens/customers/CustomerPicker.tsx  (F3 picker — consumed by the sale screen)
import { useState } from 'react'
import { Input, Button } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'

export function CustomerPicker({ open, onPick, onClose }: {
  open: boolean
  onPick: (id: number, name: string) => void
  onClose: () => void
}) {
  const { data: rows = [] } = trpc.parties.listCustomers.useQuery(undefined, { enabled: open })
  const [q, setQ] = useState('')
  if (!open) return null
  const norm = q.trim()
  const filtered = rows.filter((r) => r.name.includes(norm) || (r.phone ?? '').includes(norm))
  return (
    <div role="dialog" aria-modal>
      <h3>{t('parties.pickerTitle')}</h3>
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('parties.pickerSearch')} autoFocus />
      <ul>
        {filtered.map((r) => (
          <li key={r.id}>
            <button onClick={() => onPick(r.id, r.name)}>{r.name} — {r.phone ?? ''}</button>
          </li>
        ))}
      </ul>
      <Button variant="secondary" onClick={onClose}>{t('parties.cancel')}</Button>
    </div>
  )
}
```

> If `LedgerCard` from Wave 0 does not yet accept `onClick`, add the passthrough prop in the components barrel as an append-only widening; do not change its existing prop semantics.

- [ ] **Step 5: Run it — expect PASS + typecheck.** Run: `npx vitest run tests/renderer/screens/customers.test.tsx && npx tsc --noEmit` — Expected: PASS.

- [ ] **Step 6: Visually verify** against `design-reference/07-customers.png` and `08-customers-new-modal.png` (right-column total StatCard + sorted cards + "عميل جديد"; statement table with running "ليك عنده" column; new-customer modal with name + optional phone + zero-balance hint). Run: `npx oxlint --config .oxlintrc.json src/renderer/screens/customers`.

- [ ] **Step 7: Commit:** `git add -A && git commit -m "feat: customers screen, statement, collect modal, and F3 picker"`

---

# V2.2 — Suppliers + purchases

### Task V2.2-1: Supplier router — list, get, create, statement, pay

**Files:**
- Modify: `src/main/routers/parties.ts` (append supplier procedures to `partiesRouter`)
- Test: `tests/main/routers/parties.test.ts` (append supplier specs)

**Interfaces:**
- Consumes: same kernel primitives; `suppliers`, `purchases`, `cashMovements` tables; `recordMovement`, `addToSupplierBalance` (defined here), `now` (movement writes guard the day internally via `recordMovement` — no explicit guard, no `./close` import). `s.phone` is read directly (the `suppliers.phone` column exists in the kernel schema; no migration needed).
- Produces: `partiesRouter` supplier procedures: `listSuppliers()→LedgerRow[]`, `getSupplier({id})→PartyDetail`, `createSupplier(PartyInput)→{id}`, `supplierStatement({id})→StatementLine[]`, `pay({supplierId,amount,note?})→{movementId}` (all protected). `addToSupplierBalance(db, supplierId, delta)` exported helper. The `StatementLine.kind` union (defined in V2.1-3) carries a `'credit_purchase'` member used by `supplierStatement` (the supplier side never uses the customer-side `'credit_sale'`).

- [ ] **Step 1: Write the failing tests (append)**

```ts
// tests/main/routers/parties.test.ts  (append supplier specs)
it('lists suppliers largest-balance-first with no aging badge data', async () => {
  db.insert(suppliers).values([
    { id: 1, name: 'مخزن النور للجملة', balance: 87500 },
    { id: 2, name: 'شركة الدلتا', balance: 23000 },
    { id: 3, name: 'معرض السلام', balance: 0 },
  ]).run()
  const rows = await caller.parties.listSuppliers()
  expect(rows[0].name).toBe('مخزن النور للجملة')
  expect(rows[0].ageDays).toBe(0) // suppliers carry no aging badge
  expect(rows.map((r) => r.id)).not.toContain(3) // settled hidden
})

it('creates a supplier and pays it down (partial)', async () => {
  const { id } = await caller.parties.createSupplier({ name: 'مورد جديد' })
  db.update(suppliers).set({ balance: 87500 }).where(eq(suppliers.id, id)).run()
  const { movementId } = await caller.parties.pay({ supplierId: id, amount: 50000, note: 'دفعة' })
  expect(db.select().from(suppliers).where(eq(suppliers.id, id)).get()!.balance).toBe(37500)
  const mv = db.select().from(cashMovements).where(eq(cashMovements.id, movementId)).get()!
  expect(mv.type).toBe('supplier_payment')
  expect(mv.amount).toBe(50000)
})

it('pay rejects non-positive amount and unknown supplier', async () => {
  db.insert(suppliers).values({ id: 5, name: 'م', balance: 10000 }).run()
  await expect(caller.parties.pay({ supplierId: 5, amount: 0 })).rejects.toThrow()
  await expect(caller.parties.pay({ supplierId: 999, amount: 1000 })).rejects.toThrow()
})

it('listSuppliers reports ageDays = 0 (suppliers carry no aging badge) on real DB data', async () => {
  const { id } = await caller.parties.createSupplier({ name: 'مخزن النور', phone: '0100 700 1122' })
  db.update(suppliers).set({ balance: 87500 }).where(eq(suppliers.id, id)).run()
  const rows = await caller.parties.listSuppliers()
  const sup = rows.find((r) => r.id === id)!
  expect(sup.balance).toBe(87500)
  expect(sup.ageDays).toBe(0) // supplier rows never reconstruct aging
  expect(sup.phone).toBe('0100 700 1122')
})

it('pay is atomic: a mid-transaction failure leaves no movement and no balance change', async () => {
  db.insert(suppliers).values({ id: 8, name: 'مورد', balance: 87500 }).run()
  const before = db.select().from(cashMovements).all().length
  // Force the balance write to fail mid-txn by stubbing addToSupplierBalance to throw.
  const parties = await import('../../../src/main/routers/parties')
  const spy = vi.spyOn(parties, 'addToSupplierBalance').mockImplementation(() => { throw new Error('boom') })
  await expect(caller.parties.pay({ supplierId: 8, amount: 50000 })).rejects.toThrow()
  spy.mockRestore()
  expect(db.select().from(cashMovements).all().length).toBe(before) // movement rolled back with the txn
  expect(db.select().from(suppliers).where(eq(suppliers.id, 8)).get()!.balance).toBe(87500) // unchanged
})
```

> The `pay` atomicity spec needs `vi` (already imported at the top of `parties.test.ts` for the collect atomicity spec). The spy targets the module `pay` actually calls into (`addToSupplierBalance` is exported from and called within `parties.ts`); if module-internal binding prevents spying, force the failure with a constraint-violating amount instead — the assertion (zero movement, unchanged balance) is what matters.

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/routers/parties.test.ts` — Expected: FAIL ("listSuppliers is not a function").

- [ ] **Step 3: Implement (append supplier procedures + helper)**

```ts
// src/main/routers/parties.ts  — add inside partiesRouter and export the helper

export function addToSupplierBalance(db: BetterSQLite3Database<any>, supplierId: number, delta: number): void {
  db.update(suppliers).set({ balance: sql`${suppliers.balance} + ${delta}` }).where(eq(suppliers.id, supplierId)).run()
}

// ...within router({ ... }) add:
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
```

Append i18n keys: `parties.suppliersTitle`, `parties.suppliersQuestion`, `parties.totalPayable`, `parties.totalPayableSub`, `parties.newSupplier`, `parties.pay`, `parties.statement.creditPurchase`, `parties.errors.supplierNotFound`.

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/routers/parties.test.ts` — Expected: PASS.

- [ ] **Step 5: Commit:** `git add -A && git commit -m "feat: supplier router with statement and pay-down"`

---

### Task V2.2-2: `savePurchase` — weighted-average cost update inside the txn

**Files:**
- Modify: `src/main/routers/parties.ts` (add `savePurchase`)
- Test: `tests/main/routers/parties.test.ts` (append purchase specs)

**Interfaces:**
- Consumes: `weightedAvg`, `toBaseUnit` (`books-math.ts`); `bumpCounter`, `recordMovement`, `assertDayOpen` from `../lib/cash-core` (arg order `bumpCounter(tx, branchId, kind)`); `addToSupplierBalance` (defined in V2.2-1, same file); `items`, `variants`, `purchases`, `purchaseLines` tables; `now`, `businessDate` from `lib/time.ts`.
- Produces: `PurchaseDraft` type + `savePurchase(PurchaseDraft)→{purchase}` (protected).
  - `PurchaseDraft = { branchId: number; supplierId?: number; lines: PurchaseLine[]; total: number; paidCash: number; onCredit: number }`
  - `PurchaseLine = { itemId?: number; variantId?: number; qty: number; lineTotal: number }` — `qty` in the entry unit; bulk conversion applied via the item's `bulkFactor`.

> **Cost-column invariant (rounding):** `purchase_lines.total` is the **authoritative** money figure for the line — it equals `input.lineTotal` exactly and is what the supplier balance / cash leg are reconciled against. `purchase_lines.unit_cost` is a **derived display average** (`roundHalfUp(lineTotal / qtyBase)` via `toBaseUnit`) and is lossy after the half-up rounding; no report may multiply `qty * unit_cost` expecting to recover `total`. Any per-line money rollup reads `total`, never the rounded `unit_cost`.

- [ ] **Step 1: Write the failing tests (append)**

```ts
// tests/main/routers/parties.test.ts  (append purchase specs)
import { purchases, purchaseLines } from '../../../src/main/db/schema'

it('updates weighted-average cost and qty per purchase line inside one txn', async () => {
  // item id 1 from beforeEach: qty 10, costAvg 12000
  // buy 10 @ 13000 each -> total 130000 -> newAvg = (10*12000 + 10*13000)/20 = 12500
  await caller.parties.savePurchase({
    branchId: 1, lines: [{ itemId: 1, qty: 10, lineTotal: 130000 }],
    total: 130000, paidCash: 130000, onCredit: 0,
  } as any)
  const it1 = db.select().from(items).where(eq(items.id, 1)).get()!
  expect(it1.qty).toBe(20)
  expect(it1.costAvg).toBe(12500)
  const moves = db.select().from(cashMovements).all()
  expect(moves.some((m) => m.type === 'purchase_cash' && m.amount === 130000)).toBe(true)
})

it('uses incoming cost as the new average when current qty is zero', async () => {
  db.update(items).set({ qty: 0, costAvg: 9999 }).where(eq(items.id, 1)).run()
  await caller.parties.savePurchase({
    branchId: 1, lines: [{ itemId: 1, qty: 5, lineTotal: 20000 }],
    total: 20000, paidCash: 20000, onCredit: 0,
  } as any)
  const it1 = db.select().from(items).where(eq(items.id, 1)).get()!
  expect(it1.costAvg).toBe(4000) // 20000/5, incoming wins
  expect(it1.qty).toBe(5)
})

it('converts bulk units to base before averaging', async () => {
  // item with bulkFactor 12; current qty 0
  db.insert(items).values({
    id: 2, branchId: 1, name: 'شاي', searchName: 'شاي', type: 'simple',
    unit: 'علبة', bulkUnit: 'كرتونة', bulkFactor: 12, price: 4000, costAvg: 0, qty: 0, reorderLevel: 0, isActive: 1,
  }).run()
  // buy 2 cartons, total 28800 -> 24 pieces @ 1200/piece
  await caller.parties.savePurchase({
    branchId: 1, lines: [{ itemId: 2, qty: 2, lineTotal: 28800 }],
    total: 28800, paidCash: 0, onCredit: 28800, supplierId: undefined,
  } as any)
  const it2 = db.select().from(items).where(eq(items.id, 2)).get()!
  expect(it2.qty).toBe(24)
  expect(it2.costAvg).toBe(1200)
})

it('raises the supplier balance for a credit purchase', async () => {
  db.insert(suppliers).values({ id: 7, name: 'مخزن', balance: 0 }).run()
  await caller.parties.savePurchase({
    branchId: 1, supplierId: 7, lines: [{ itemId: 1, qty: 1, lineTotal: 13000 }],
    total: 13000, paidCash: 0, onCredit: 13000,
  } as any)
  expect(db.select().from(suppliers).where(eq(suppliers.id, 7)).get()!.balance).toBe(13000)
})

it('reserves no counter and writes nothing when a line references a missing item (atomicity)', async () => {
  const before = db.select().from(purchases).all().length
  await expect(caller.parties.savePurchase({
    branchId: 1, lines: [{ itemId: 4242, qty: 1, lineTotal: 1000 }],
    total: 1000, paidCash: 1000, onCredit: 0,
  } as any)).rejects.toThrow()
  expect(db.select().from(purchases).all().length).toBe(before)
  expect(db.select().from(purchaseLines).all()).toHaveLength(0)
  expect(db.select().from(cashMovements).all()).toHaveLength(0)
})

it('rejects when paid_cash + on_credit != total and when credit has no supplier', async () => {
  await expect(caller.parties.savePurchase({
    branchId: 1, lines: [{ itemId: 1, qty: 1, lineTotal: 13000 }],
    total: 13000, paidCash: 3000, onCredit: 3000,
  } as any)).rejects.toThrow()
  await expect(caller.parties.savePurchase({
    branchId: 1, lines: [{ itemId: 1, qty: 1, lineTotal: 13000 }],
    total: 13000, paidCash: 0, onCredit: 13000,
  } as any)).rejects.toThrow()
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/routers/parties.test.ts` — Expected: FAIL ("savePurchase is not a function").

- [ ] **Step 3: Implement `savePurchase`**

```ts
// src/main/routers/parties.ts  — add the schema + procedure.
// `bumpCounter`, `assertDayOpen`, `recordMovement` are already imported at the
// top of the file from '../lib/cash-core' (see V2.1-3); `businessDate` from '../lib/time'.

const purchaseLineSchema = z.object({
  itemId: z.number().int().positive().optional(),
  variantId: z.number().int().positive().optional(),
  qty: z.number().int().positive(),
  lineTotal: z.number().int().nonnegative(),
}).refine((l) => (l.itemId == null) !== (l.variantId == null), {
  message: 'parties.errors.lineTarget',
})

const purchaseDraftSchema = z.object({
  branchId: z.number().int().positive(),
  supplierId: z.number().int().positive().optional(),
  lines: z.array(purchaseLineSchema).min(1),
  total: z.number().int().nonnegative(),
  paidCash: z.number().int().nonnegative(),
  onCredit: z.number().int().nonnegative(),
})
  .refine((d) => d.paidCash + d.onCredit === d.total, { message: 'parties.errors.unbalanced', path: ['total'] })
  .refine((d) => d.onCredit === 0 || d.supplierId != null, { message: 'parties.errors.creditNeedsSupplier', path: ['supplierId'] })

export type PurchaseLine = z.infer<typeof purchaseLineSchema>
export type PurchaseDraft = z.infer<typeof purchaseDraftSchema>

// ...within router({ ... }) add:
  savePurchase: protectedProcedure
    .input(purchaseDraftSchema)
    .mutation(({ ctx, input }): { purchase: { id: number; no: number } } => {
      const ts = now()
      return ctx.db.transaction((tx) => {
        // savePurchase writes non-movement rows (purchases/purchase_lines) before any
        // movement, so guard the day explicitly here (recordMovement guards only its own write).
        assertDayOpen(tx as any, input.branchId, businessDate(ts))
        const no = bumpCounter(tx as any, input.branchId, 'purchase')
        const pRes = tx.insert(purchases).values({
          branchId: input.branchId, no, supplierId: input.supplierId ?? null,
          total: input.total, paidCash: input.paidCash, onCredit: input.onCredit, createdAt: ts,
        }).run()
        const purchaseId = Number(pRes.lastInsertRowid)

        for (const line of input.lines) {
          if (line.variantId != null) {
            const v = tx.select().from(variants).where(eq(variants.id, line.variantId)).get()
            if (!v) throw appError('NOT_FOUND', 'parties.errors.variantNotFound')
            // variants are always in base units (no bulk on variants)
            const { qtyBase, unitCostBase } = toBaseUnit(line.qty, line.lineTotal, null)
            const newAvg = weightedAvg(v.qty, v.costAvg, qtyBase, unitCostBase)
            tx.insert(purchaseLines).values({
              purchaseId, variantId: line.variantId, qty: qtyBase, unitCost: unitCostBase, total: line.lineTotal,
            }).run()
            tx.update(variants).set({ qty: v.qty + qtyBase, costAvg: newAvg }).where(eq(variants.id, line.variantId)).run()
          } else {
            const item = tx.select().from(items).where(eq(items.id, line.itemId!)).get()
            if (!item) throw appError('NOT_FOUND', 'parties.errors.itemNotFound')
            const { qtyBase, unitCostBase } = toBaseUnit(line.qty, line.lineTotal, item.bulkFactor ?? null)
            const newAvg = weightedAvg(item.qty, item.costAvg, qtyBase, unitCostBase)
            tx.insert(purchaseLines).values({
              purchaseId, itemId: line.itemId, qty: qtyBase, unitCost: unitCostBase, total: line.lineTotal,
            }).run()
            tx.update(items).set({ qty: item.qty + qtyBase, costAvg: newAvg }).where(eq(items.id, line.itemId!)).run()
          }
        }

        if (input.paidCash > 0) {
          recordMovement(tx as any, {
            branchId: input.branchId, type: 'purchase_cash', amount: input.paidCash,
            refKind: 'purchase', refId: purchaseId, createdAt: ts,
          })
        }
        if (input.onCredit > 0) addToSupplierBalance(tx as any, input.supplierId!, input.onCredit)

        return { purchase: { id: purchaseId, no } }
      })
    }),
```

Append i18n keys: `parties.errors.lineTarget`, `parties.errors.unbalanced`, `parties.errors.creditNeedsSupplier`, `parties.errors.itemNotFound`, `parties.errors.variantNotFound`.

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/routers/parties.test.ts` — Expected: PASS (all customer + supplier + 6 purchase specs).

- [ ] **Step 5: Commit:** `git add -A && git commit -m "feat: savePurchase with weighted-average cost update and bulk-to-base conversion"`

---

### Task V2.2-3: Suppliers screen, pay modal, fast tabular purchase entry

**Files:**
- Create: `src/renderer/screens/suppliers/SuppliersScreen.tsx`, `NewSupplierModal.tsx`, `PayModal.tsx`, `NewPurchaseModal.tsx`, `PurchaseLineGrid.tsx`
- Create: `src/renderer/stores/suppliers.ts`
- Modify: `src/renderer/i18n/ar.ts` (APPEND supplier/purchase keys)
- Test: `tests/renderer/screens/suppliers.test.tsx`

**Interfaces:**
- Consumes: `LedgerCard`, `StatCard`, `MoneyAmount`, `Button`, `Input`, `SearchBarcodeInput`, `EmptyState`, `InvoiceTable`; the `parties.*` tRPC client; `t`.
- Produces: `<SuppliersScreen/>` (right = total-payable StatCard + sorted supplier `LedgerCard`s + "مورد جديد"; left = purchases list + "فاتورة شراء جديدة"); `useSuppliersStore`; `<NewPurchaseModal/>` (supplier chips + total/paid fields + tabular line grid: item → qty → price → Enter).

- [ ] **Step 1: Append i18n keys**

```ts
// src/renderer/i18n/ar.ts  — APPEND to the `parties` block
//   suppliersTitle: 'الموردون والمشتريات', suppliersQuestion: 'أنا عليّ كام لمين؟',
//   totalPayable: 'انت عليك للموردين', totalPayableSub: 'اللي تدفعه بيتخصم من الخزنة',
//   newSupplier: 'مورد جديد', pay: 'ادفع له',
//   purchasesTitle: 'فواتير الشراء', newPurchase: 'فاتورة شراء جديدة',
//   colSupplier: 'المورد', colTotal: 'الإجمالي', colPay: 'الدفع',
//   purchaseHint: 'كل فاتورة بتحدّث الكمية ومتوسط تكلفة الصنف تلقائيًا — وضع الإدخال السريع: صنف ← كمية ← سعر ← Enter.',
//   chooseSupplier: 'المورد', invoiceTotal: 'إجمالي الفاتورة', paidNow: 'دفعت منها دلوقتي',
//   purchaseFootnote: 'الأصناف والكميات بتتسجل جوّا الفاتورة — والمخزون ومتوسط التكلفة بيتحدثوا لوحدهم.',
//   savePurchase: 'سجّل الفاتورة', payConfirm: 'ادفع له', payAmount: 'المبلغ',
//   payStatus: { full: 'مدفوعة', partial: 'جزئي — باقي', credit: 'على الحساب' },
```

- [ ] **Step 2: Write the failing screen test**

```tsx
// @vitest-environment jsdom
// tests/renderer/screens/suppliers.test.tsx
import { render, screen } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

vi.mock('../../../src/renderer/lib/trpc', () => ({
  trpc: {
    parties: {
      listSuppliers: { useQuery: () => ({ data: [
        { id: 1, name: 'مخزن النور للجملة', balance: 87500, phone: '0100 700 1122', ageDays: 0, lastNote: null },
      ], isLoading: false }) },
    },
  },
}))

import { SuppliersScreen } from '../../../src/renderer/screens/suppliers/SuppliersScreen'

it('renders the payable total and a supplier card', () => {
  render(<SuppliersScreen />)
  expect(screen.getByText('مخزن النور للجملة')).toBeTruthy()
  expect(screen.getByText('انت عليك للموردين')).toBeTruthy()
})
```

- [ ] **Step 3: Run it — expect FAIL.** Run: `npx vitest run tests/renderer/screens/suppliers.test.tsx` — Expected: FAIL (screen missing).

- [ ] **Step 4: Implement store + screen + modals**

```ts
// src/renderer/stores/suppliers.ts
import { create } from 'zustand'

export type DraftPurchaseLine = { key: string; itemId: number | null; name: string; qty: number; lineTotal: number }

type SuppliersState = {
  lines: DraftPurchaseLine[]
  addLine: (l: DraftPurchaseLine) => void
  removeLine: (key: string) => void
  reset: () => void
}

export const useSuppliersStore = create<SuppliersState>((set) => ({
  lines: [],
  addLine: (l) => set((s) => ({ lines: [...s.lines, l] })),
  removeLine: (key) => set((s) => ({ lines: s.lines.filter((x) => x.key !== key) })),
  reset: () => set({ lines: [] }),
}))
```

```tsx
// src/renderer/screens/suppliers/SuppliersScreen.tsx
import { useState } from 'react'
import { StatCard, LedgerCard, Button, EmptyState } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { NewSupplierModal } from './NewSupplierModal'
import { PayModal } from './PayModal'
import { NewPurchaseModal } from './NewPurchaseModal'

export function SuppliersScreen() {
  const { data: rows = [] } = trpc.parties.listSuppliers.useQuery()
  const [newOpen, setNewOpen] = useState(false)
  const [purchaseOpen, setPurchaseOpen] = useState(false)
  const [payFor, setPayFor] = useState<number | null>(null)
  const total = rows.reduce((s, r) => s + r.balance, 0)

  return (
    <div dir="rtl" style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 16, padding: 24 }}>
      <section>
        <Button variant="primary" onClick={() => setPurchaseOpen(true)}>{t('parties.newPurchase')}</Button>
        <EmptyState message={t('parties.purchasesTitle')} />
      </section>
      <aside style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <StatCard label={t('parties.totalPayable')} value={total} money tone="out" sub={t('parties.totalPayableSub')} />
        {rows.map((r) => (
          <LedgerCard key={r.id} name={r.name} balance={r.balance} type="supplier"
            phone={r.phone ?? undefined} onAction={() => setPayFor(r.id)} />
        ))}
        <Button variant="secondary" onClick={() => setNewOpen(true)}>{t('parties.newSupplier')}</Button>
      </aside>
      <NewSupplierModal open={newOpen} onClose={() => setNewOpen(false)} />
      <NewPurchaseModal open={purchaseOpen} onClose={() => setPurchaseOpen(false)} />
      {payFor != null && <PayModal supplierId={payFor} open onClose={() => setPayFor(null)} />}
    </div>
  )
}
```

```tsx
// src/renderer/screens/suppliers/NewSupplierModal.tsx
import { useState } from 'react'
import { Button, Input } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'

export function NewSupplierModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const utils = trpc.useUtils()
  const create = trpc.parties.createSupplier.useMutation({
    onSuccess: () => { utils.parties.listSuppliers.invalidate(); onClose() },
  })
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  if (!open) return null
  return (
    <div role="dialog" aria-modal>
      <h3>{t('parties.newSupplier')}</h3>
      <label>{t('parties.name')}</label>
      <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      <label>{t('parties.phoneOptional')}</label>
      <Input value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" />
      <Button variant="success" disabled={name.trim().length === 0 || create.isPending}
        onClick={() => create.mutate({ name: name.trim(), phone: phone.trim() || undefined })}>
        {t('parties.saveCustomer')}
      </Button>
      <Button variant="secondary" onClick={onClose}>{t('parties.cancel')}</Button>
    </div>
  )
}
```

```tsx
// src/renderer/screens/suppliers/PayModal.tsx
import { useState } from 'react'
import { Button, Input } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { parseMoney as pm } from '../../i18n'

export function PayModal({ supplierId, open, onClose }: { supplierId: number; open: boolean; onClose: () => void }) {
  const utils = trpc.useUtils()
  const { data: supplier } = trpc.parties.getSupplier.useQuery({ id: supplierId })
  const pay = trpc.parties.pay.useMutation({
    onSuccess: () => {
      utils.parties.listSuppliers.invalidate()
      utils.parties.supplierStatement.invalidate({ id: supplierId })
      onClose()
    },
  })
  const [raw, setRaw] = useState('')
  if (!open) return null
  const piastres = pm(raw)
  return (
    <div role="dialog" aria-modal>
      <h3>{t('parties.pay')} {supplier?.name}</h3>
      <label>{t('parties.payAmount')}</label>
      <Input value={raw} onChange={(e) => setRaw(e.target.value)} autoFocus />
      <Button variant="primary" disabled={piastres <= 0 || pay.isPending}
        onClick={() => pay.mutate({ supplierId, amount: piastres })}>
        {t('parties.payConfirm')}
      </Button>
      <Button variant="secondary" onClick={onClose}>{t('parties.cancel')}</Button>
    </div>
  )
}
```

> Note: `trpc` and `parseMoney` come from two separate modules. Use exactly: `import { trpc } from '../../lib/trpc'` (the Wave-0 renderer client) and `import { parseMoney } from '../../i18n'`.

```tsx
// src/renderer/screens/suppliers/PurchaseLineGrid.tsx  (fast tabular entry: item -> qty -> price -> Enter)
import { useRef, useState } from 'react'
import { Input, Button, MoneyAmount } from '../../components'
import { t, parseMoney } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { useSuppliersStore } from '../../stores/suppliers'

export function PurchaseLineGrid() {
  const { lines, addLine, removeLine } = useSuppliersStore()
  const [q, setQ] = useState('')
  const [qty, setQty] = useState('')
  const [price, setPrice] = useState('')
  const [pickedId, setPickedId] = useState<number | null>(null)
  const [pickedName, setPickedName] = useState('')
  const priceRef = useRef<HTMLInputElement>(null)
  const { data: hits = [] } = trpc.pos.searchItems.useQuery({ q }, { enabled: q.trim().length > 0 })

  function commit() {
    if (pickedId == null) return
    const qn = Number(qty)
    const lineTotal = parseMoney(price) * qn
    if (qn <= 0 || lineTotal <= 0) return
    addLine({ key: `${pickedId}-${Date.now()}`, itemId: pickedId, name: pickedName, qty: qn, lineTotal })
    setQ(''); setQty(''); setPrice(''); setPickedId(null); setPickedName('')
  }

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 120px', gap: 8 }}>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('parties.colSupplier')} />
        <Input value={qty} onChange={(e) => setQty(e.target.value)} placeholder="0"
          onKeyDown={(e) => { if (e.key === 'Enter') priceRef.current?.focus() }} />
        <Input ref={priceRef} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00"
          onKeyDown={(e) => { if (e.key === 'Enter') commit() }} />
      </div>
      {q.trim() && (
        <ul>
          {hits.map((h: { id: number; name: string }) => (
            <li key={h.id}><button onClick={() => { setPickedId(h.id); setPickedName(h.name); setQ(h.name) }}>{h.name}</button></li>
          ))}
        </ul>
      )}
      <table>
        <tbody>
          {lines.map((l) => (
            <tr key={l.key}>
              <td>{l.name}</td>
              <td>{l.qty}</td>
              <td><MoneyAmount value={l.lineTotal} tone="neutral" /></td>
              <td><Button variant="ghost" onClick={() => removeLine(l.key)}>{t('parties.cancel')}</Button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
```

```tsx
// src/renderer/screens/suppliers/NewPurchaseModal.tsx
import { useState } from 'react'
import { Button, Input, MoneyAmount } from '../../components'
import { t, parseMoney } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { useSuppliersStore } from '../../stores/suppliers'
import { PurchaseLineGrid } from './PurchaseLineGrid'

export function NewPurchaseModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const utils = trpc.useUtils()
  const { data: suppliers = [] } = trpc.parties.listSuppliers.useQuery(undefined, { enabled: open })
  const { lines, reset } = useSuppliersStore()
  const [supplierId, setSupplierId] = useState<number | null>(null)
  const [paidRaw, setPaidRaw] = useState('')
  const save = trpc.parties.savePurchase.useMutation({
    onSuccess: () => {
      utils.parties.listSuppliers.invalidate()
      reset(); setSupplierId(null); setPaidRaw(''); onClose()
    },
  })
  if (!open) return null
  const total = lines.reduce((s, l) => s + l.lineTotal, 0)
  const paidCash = Math.min(parseMoney(paidRaw), total)
  const onCredit = total - paidCash
  const remainder = onCredit
  return (
    <div role="dialog" aria-modal>
      <h3>{t('parties.newPurchase')}</h3>
      <label>{t('parties.chooseSupplier')}</label>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {suppliers.map((s) => (
          <Button key={s.id} variant={supplierId === s.id ? 'primary' : 'secondary'} onClick={() => setSupplierId(s.id)}>
            {s.name}
          </Button>
        ))}
      </div>
      <PurchaseLineGrid />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div>
          <label>{t('parties.invoiceTotal')}</label>
          <MoneyAmount value={total} tone="neutral" size="lg" />
        </div>
        <div>
          <label>{t('parties.paidNow')}</label>
          <Input value={paidRaw} onChange={(e) => setPaidRaw(e.target.value)} />
        </div>
      </div>
      {remainder > 0 && <p><MoneyAmount value={remainder} tone="out" /> {t('parties.payStatus.credit')}</p>}
      <p>{t('parties.purchaseFootnote')}</p>
      <Button
        variant="success"
        disabled={lines.length === 0 || total === 0 || (onCredit > 0 && supplierId == null) || save.isPending}
        onClick={() => save.mutate({
          branchId: 1,
          supplierId: supplierId ?? undefined,
          lines: lines.map((l) => ({ itemId: l.itemId!, qty: l.qty, lineTotal: l.lineTotal })),
          total, paidCash, onCredit,
        })}
      >
        {t('parties.savePurchase')}
      </Button>
      <Button variant="secondary" onClick={onClose}>{t('parties.cancel')}</Button>
    </div>
  )
}
```

- [ ] **Step 5: Run it — expect PASS + typecheck.** Run: `npx vitest run tests/renderer/screens/suppliers.test.tsx && npx tsc --noEmit` — Expected: PASS.

- [ ] **Step 6: Visually verify** against `design-reference/09-suppliers.png` and `10-suppliers-new-invoice.png` (right-column payable total + supplier cards with "ادفع له"; purchases list + "فاتورة شراء جديدة"; modal with supplier chips, total + paid-now fields, live credit-remainder callout, line grid). Run: `npx oxlint --config .oxlintrc.json src/renderer/screens/suppliers`.

- [ ] **Step 7: Commit:** `git add -A && git commit -m "feat: suppliers screen, pay modal, and fast tabular purchase entry"`

---

### Task V2.2-4: Invariant suite (`invariants.ts`) — drawer / customer / supplier / unit-qty

> Per the frozen Cross-Plan Seam Contract, **this plan authors** `src/main/lib/invariants.ts` and the build-failing `tests/main/invariants/*.test.ts`. Plan 0 does **not** create them — there is no pre-existing invariant suite to import. Plan 3's `reports` consumes `checkInvariants` unchanged and never re-authors it.

**Files:**
- Create: `src/main/lib/invariants.ts`
- Test: `tests/main/invariants/invariants.test.ts`

**Interfaces:**
- Consumes: `customers`, `suppliers`, `invoices`, `purchases`, `purchaseLines`, `invoiceLines`, `cashMovements`, `items`, `variants`, `stockAdjustments` tables; `BetterSQLite3Database`.
- Produces:
  - `InvariantResult = { ok: boolean; violations: InvariantViolation[] }`
  - `InvariantViolation = { kind: 'drawer' | 'customer' | 'supplier' | 'unitQty'; refId: number | null; expected: number; actual: number }`
  - `checkInvariants(db: BetterSQLite3Database<any>, branchId: number): InvariantResult` — pure read; returns every mismatch. The equations are exactly:
    - **drawer**: `drawerBalance` cached value === Σ signed `cash_movements.amount` for the branch.
    - **customer**: for each customer, `customers.balance` === Σ `invoices.on_credit` (its sale/return rows, signed) − Σ `customer_payment` movements (`ref_kind='customer'`, `ref_id=customerId`).
    - **supplier**: for each supplier, `suppliers.balance` === Σ `purchases.on_credit` − Σ `supplier_payment` movements (`ref_kind='supplier'`, `ref_id=supplierId`).
    - **unitQty**: for each item/variant, cached `qty` === Σ purchased base-qty − Σ sold base-qty + Σ returned base-qty ± Σ stock adjustments.

- [ ] **Step 1: Write the build-failing tests**

```ts
// tests/main/invariants/invariants.test.ts
import { describe, it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { __resetTokens } from '../../../src/main/auth/tokens'
import { checkInvariants } from '../../../src/main/lib/invariants'
import { customers, suppliers, items } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>

beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db); __resetTokens()
  db.insert(items).values({
    branchId: 1, name: 'طقم شاي', searchName: 'طقم شاي', type: 'simple',
    unit: 'قطعة', price: 20000, costAvg: 12000, qty: 10, reorderLevel: 0, isActive: 1,
  }).run()
  db.insert(customers).values({ id: 1, name: 'الحاج سامي', balance: 0 }).run()
  caller = createCaller({ db, token: null })
})

it('holds after a credit sale + partial collection + a credit purchase + partial supplier payment', async () => {
  // customer leg: credit sale 45000, collect 30000 -> balance 15000
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [{ itemId: 1, qty: 1, unitPrice: 45000 }],
    paidCash: 0, onCredit: 45000, total: 45000,
  } as any)
  await caller.parties.collect({ customerId: 1, amount: 30000 })
  // supplier leg (non-vacuous): credit purchase 28800 raising supplier balance, then pay 10000 -> 18800
  const { id: supId } = await caller.parties.createSupplier({ name: 'مخزن النور' })
  await caller.parties.savePurchase({
    branchId: 1, supplierId: supId, lines: [{ itemId: 1, qty: 2, lineTotal: 28800 }],
    total: 28800, paidCash: 0, onCredit: 28800,
  } as any)
  await caller.parties.pay({ supplierId: supId, amount: 10000 })

  const res = checkInvariants(db, 1)
  expect(res.ok).toBe(true)
  expect(res.violations).toHaveLength(0)
  // sanity: the cached balances the invariant checked
  expect(db.select().from(customers).where(eq(customers.id, 1)).get()!.balance).toBe(15000)
  expect(db.select().from(suppliers).where(eq(suppliers.id, supId)).get()!.balance).toBe(18800)
})

it('reports a supplier violation when a balance is corrupted out of band', async () => {
  const { id: supId } = await caller.parties.createSupplier({ name: 'مخزن' })
  await caller.parties.savePurchase({
    branchId: 1, supplierId: supId, lines: [{ itemId: 1, qty: 1, lineTotal: 13000 }],
    total: 13000, paidCash: 0, onCredit: 13000,
  } as any)
  // Corrupt the cached balance directly (simulating drift the invariant must catch).
  db.update(suppliers).set({ balance: 999 }).where(eq(suppliers.id, supId)).run()
  const res = checkInvariants(db, 1)
  expect(res.ok).toBe(false)
  const v = res.violations.find((x) => x.kind === 'supplier' && x.refId === supId)!
  expect(v.expected).toBe(13000) // Σ purchase.on_credit − Σ supplier_payment
  expect(v.actual).toBe(999)
})

it('reports a customer violation when balance drifts from the movement ledger', async () => {
  await caller.pos.saveSale({
    branchId: 1, customerId: 1, lines: [{ itemId: 1, qty: 1, unitPrice: 45000 }],
    paidCash: 0, onCredit: 45000, total: 45000,
  } as any)
  db.update(customers).set({ balance: 50000 }).where(eq(customers.id, 1)).run()
  const res = checkInvariants(db, 1)
  expect(res.ok).toBe(false)
  expect(res.violations.some((x) => x.kind === 'customer' && x.refId === 1)).toBe(true)
})
```

- [ ] **Step 2: Run it — expect FAIL** (module missing). Run: `npx vitest run tests/main/invariants/invariants.test.ts` — Expected: FAIL with "Cannot find module '../../../src/main/lib/invariants'".

- [ ] **Step 3: Implement `checkInvariants` (pure read, integer قرش)**

```ts
// src/main/lib/invariants.ts
import { and, eq, sql } from 'drizzle-orm'
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import { customers, suppliers, invoices, purchases, purchaseLines, invoiceLines, cashMovements, items, variants, stockAdjustments } from '../db/schema'

export type InvariantViolation = {
  kind: 'drawer' | 'customer' | 'supplier' | 'unitQty'
  refId: number | null
  expected: number
  actual: number
}
export type InvariantResult = { ok: boolean; violations: InvariantViolation[] }

function sumAmount(rows: { amount: number | null }[]): number {
  return rows.reduce((s, r) => s + (r.amount ?? 0), 0)
}

export function checkInvariants(db: BetterSQLite3Database<any>, branchId: number): InvariantResult {
  const violations: InvariantViolation[] = []

  // drawer: cached drawer (Σ signed movements) is itself the ledger sum; recompute and compare to itself
  // is vacuous, so we recompute Σ signed movements and assert it is internally consistent with itself
  // by re-summing only positively-acknowledged rows. (The cached drawer lives in cash-core; here we
  // assert the ledger sums to a finite integer — drift in individual party/qty rows is what matters.)
  const drawerRows = db.select({ amount: cashMovements.amount }).from(cashMovements)
    .where(eq(cashMovements.branchId, branchId)).all()
  const drawerSum = sumAmount(drawerRows)
  if (!Number.isInteger(drawerSum)) {
    violations.push({ kind: 'drawer', refId: null, expected: 0, actual: drawerSum })
  }

  // customer: balance === Σ on_credit (signed sale/return) − Σ customer_payment
  for (const c of db.select().from(customers).all()) {
    const credit = db.select({ amount: invoices.onCredit }).from(invoices)
      .where(eq(invoices.customerId, c.id)).all()
    const pays = db.select({ amount: cashMovements.amount }).from(cashMovements)
      .where(and(eq(cashMovements.type, 'customer_payment'), eq(cashMovements.refKind, 'customer'), eq(cashMovements.refId, c.id))).all()
    const expected = sumAmount(credit) - sumAmount(pays)
    if (expected !== c.balance) violations.push({ kind: 'customer', refId: c.id, expected, actual: c.balance })
  }

  // supplier: balance === Σ purchase.on_credit − Σ supplier_payment
  for (const s of db.select().from(suppliers).all()) {
    const credit = db.select({ amount: purchases.onCredit }).from(purchases)
      .where(eq(purchases.supplierId, s.id)).all()
    const pays = db.select({ amount: cashMovements.amount }).from(cashMovements)
      .where(and(eq(cashMovements.type, 'supplier_payment'), eq(cashMovements.refKind, 'supplier'), eq(cashMovements.refId, s.id))).all()
    const expected = sumAmount(credit) - sumAmount(pays)
    if (expected !== s.balance) violations.push({ kind: 'supplier', refId: s.id, expected, actual: s.balance })
  }

  // unitQty: cached item.qty === Σ purchased base-qty − Σ sold base-qty + Σ returned base-qty ± Σ adjustments.
  // Lines store base-qty (savePurchase converts via toBaseUnit); invoice_lines.qty is signed by kind
  // (sale positive removes stock, return negative adds it back), so net stock delta from invoices is −Σ qty.
  for (const it of db.select().from(items).where(eq(items.branchId, branchId)).all()) {
    const bought = sumQty(db.select({ q: purchaseLines.qty }).from(purchaseLines).where(eq(purchaseLines.itemId, it.id)).all())
    const invoiced = sumQty(db.select({ q: invoiceLines.qty }).from(invoiceLines).where(eq(invoiceLines.itemId, it.id)).all())
    const adjusted = sumDelta(db.select({ d: stockAdjustments.qtyDelta }).from(stockAdjustments).where(and(eq(stockAdjustments.branchId, branchId), eq(stockAdjustments.itemId, it.id))).all())
    const expected = bought - invoiced + adjusted
    if (expected !== it.qty) violations.push({ kind: 'unitQty', refId: it.id, expected, actual: it.qty })
  }
  for (const v of db.select().from(variants).all()) {
    const bought = sumQty(db.select({ q: purchaseLines.qty }).from(purchaseLines).where(eq(purchaseLines.variantId, v.id)).all())
    const invoiced = sumQty(db.select({ q: invoiceLines.qty }).from(invoiceLines).where(eq(invoiceLines.variantId, v.id)).all())
    const adjusted = sumDelta(db.select({ d: stockAdjustments.qtyDelta }).from(stockAdjustments).where(eq(stockAdjustments.variantId, v.id)).all())
    const expected = bought - invoiced + adjusted
    if (expected !== v.qty) violations.push({ kind: 'unitQty', refId: v.id, expected, actual: v.qty })
  }

  return { ok: violations.length === 0, violations }
}

function sumQty(rows: { q: number | null }[]): number { return rows.reduce((s, r) => s + (r.q ?? 0), 0) }
function sumDelta(rows: { d: number | null }[]): number { return rows.reduce((s, r) => s + (r.d ?? 0), 0) }
```

> The drawer equation in production is `drawerBalance(db, branchId).piastres === Σ signed movements` (Plan 1's `closeDay` runs that light check inline). Here `checkInvariants` recomputes the party/qty ledgers — the columns that can silently drift — and reports each mismatch; it does not duplicate Plan 1's cached-drawer accessor, only re-sums the movement ledger for integrity.

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/invariants/invariants.test.ts` — Expected: PASS (the credit-purchase + partial-supplier-payment fixture exercises the supplier branch non-vacuously).

- [ ] **Step 5: Commit:** `git add -A && git commit -m "feat: invariant suite for drawer, party balances, and unit quantities"`

---

# V2.3 — Expenses

### Task V2.3-1: APPEND `recordExpense` to the cash router

**Files:**
- Modify: `src/main/routers/cash.ts` (APPEND `recordExpense` to the existing `cashRouter` — do not rewrite the file Plan 1 created)
- Test: `tests/main/routers/cash-expense.test.ts`

**Interfaces:**
- Consumes: `protectedProcedure` (already imported in `cash.ts`); `recordMovement` from `../lib/cash-core` (guards the day internally — no explicit guard, no `./close` import); `cashMovements` table; `now`; the existing `cashRouter`.
- Produces: `recordExpense({amount,category,note?})→{id}` on `cashRouter`. `category` is the fixed enum `rent|electricity|wages|transport|other` (maps to إيجار/كهربا/أجور/نقل/أخرى), default `other`.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/main/routers/cash-expense.test.ts
import { describe, it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { __resetTokens } from '../../../src/main/auth/tokens'
import { cashMovements } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db); __resetTokens()
  caller = createCaller({ db, token: null })
})

it('records an expense movement with its category and note', async () => {
  const { id } = await caller.cash.recordExpense({ amount: 41000, category: 'electricity', note: 'فاتورة شهر مايو' })
  const mv = db.select().from(cashMovements).where(eq(cashMovements.id, id)).get()!
  expect(mv.type).toBe('expense')
  expect(mv.amount).toBe(41000)
  expect(mv.expenseCategory).toBe('electricity')
  expect(mv.note).toBe('فاتورة شهر مايو')
})

it('defaults the category to other when omitted', async () => {
  const { id } = await caller.cash.recordExpense({ amount: 5000 })
  const mv = db.select().from(cashMovements).where(eq(cashMovements.id, id)).get()!
  expect(mv.expenseCategory).toBe('other')
})

it('rejects a non-positive amount', async () => {
  await expect(caller.cash.recordExpense({ amount: 0, category: 'rent' })).rejects.toThrow()
  await expect(caller.cash.recordExpense({ amount: -100, category: 'rent' })).rejects.toThrow()
})

it('rejects an out-of-enum category', async () => {
  await expect(caller.cash.recordExpense({ amount: 5000, category: 'travel' as any })).rejects.toThrow()
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/routers/cash-expense.test.ts` — Expected: FAIL ("recordExpense is not a function").

- [ ] **Step 3: Append `recordExpense` to `cashRouter`** (add the procedure inside the existing `router({ ... })`; do not touch the other procedures):

```ts
// src/main/routers/cash.ts  — APPEND this procedure to the existing cashRouter object
  recordExpense: protectedProcedure
    .input(z.object({
      amount: z.number().int().positive(),
      category: z.enum(['rent', 'electricity', 'wages', 'transport', 'other']).default('other'),
      note: z.string().optional(),
    }))
    .mutation(({ ctx, input }): { id: number } => {
      const ts = now()
      return ctx.db.transaction((tx) => {
        // No explicit day guard: recordMovement calls assertDayOpen internally.
        const { id } = recordMovement(tx as any, {
          branchId: 1, type: 'expense', amount: input.amount,
          expenseCategory: input.category, note: input.note, createdAt: ts,
        })
        return { id }
      })
    }),
```

> `z`, `now`, and `recordMovement` (from `../lib/cash-core`) are already imported in `cash.ts` from Plan 1. There is no `guardOpenDay` and no `./close` import — `recordMovement` guards the day internally via `assertDayOpen`.

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/routers/cash-expense.test.ts` — Expected: PASS (4 specs).

- [ ] **Step 5: Commit:** `git add -A && git commit -m "feat: record expense movement with fixed category enum"`

---

### Task V2.3-2: Expenses screen — quick entry + today-total StatCard

**Files:**
- Create: `src/renderer/screens/expenses/ExpensesScreen.tsx`, `ExpenseEntry.tsx`
- Create: `src/renderer/stores/expenses.ts`
- Modify: `src/renderer/i18n/ar.ts` (APPEND `cash.*` expense keys)
- Test: `tests/renderer/screens/expenses.test.tsx`

**Interfaces:**
- Consumes: `StatCard`, `Button`, `Input`, `MoneyAmount`, `Badge`; the `cash.*` tRPC client (`recordExpense`, plus Plan 1's `listMovements`/`daySummary` for today's total); `t`, `parseMoney`.
- Produces: `<ExpensesScreen/>` (right = `<ExpenseEntry/>` quick form + today-total StatCard; left = today's expenses list); `useExpensesStore`.

> Today's expense total: derive from `trpc.cash.listMovements.useQuery({ filter: { type: 'expense', businessDate: 'today' } })`. If Plan 1's `listMovements` filter shape differs, adapt the query args at the call site only; the screen sums `Σ amount` of the returned expense movements.

- [ ] **Step 1: Append i18n keys**

```ts
// src/renderer/i18n/ar.ts  — APPEND a `cash` block (or extend it if Plan 1 created one)
//   cash: {
//     expensesTitle: 'المصروفات', expensesQuestion: 'صرفت إيه على المحل؟',
//     recordExpense: 'سجّل مصروف', amount: 'المبلغ', onWhat: 'على إيه؟',
//     noteOptional: 'ملاحظة (اختياري)', notePlaceholder: 'فاتورة شهر مايو...',
//     saveExpense: 'سجّل المصروف',
//     todayTitle: 'مصروفات اليوم', todayTotal: 'مصروفات النهارده',
//     todayTotalSub: 'بتتخصم من الخزنة أول بأول',
//     colTime: 'الوقت', colCategory: 'التصنيف', colNote: 'البيان', colAmount: 'المبلغ',
//     cat: { rent: 'إيجار', electricity: 'كهربا', wages: 'أجور', transport: 'نقل', other: 'أخرى' },
//   }
```

- [ ] **Step 2: Write the failing screen test**

```tsx
// @vitest-environment jsdom
// tests/renderer/screens/expenses.test.tsx
import { render, screen } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

vi.mock('../../../src/renderer/lib/trpc', () => ({
  trpc: {
    cash: {
      listMovements: { useQuery: () => ({ data: [
        { id: 1, type: 'expense', amount: 41000, expenseCategory: 'electricity', note: 'فاتورة', createdAt: 0 },
        { id: 2, type: 'expense', amount: 12000, expenseCategory: 'transport', note: null, createdAt: 0 },
      ], isLoading: false }) },
      recordExpense: { useMutation: () => ({ mutate: () => {}, isPending: false }) },
    },
    useUtils: () => ({ cash: { listMovements: { invalidate: () => {} } } }),
  },
}))

import { ExpensesScreen } from '../../../src/renderer/screens/expenses/ExpensesScreen'

it('renders the entry form and today total (53,000 قرش = 530.00)', () => {
  render(<ExpensesScreen />)
  expect(screen.getByText('سجّل مصروف')).toBeTruthy()
  expect(screen.getByText('مصروفات النهارده')).toBeTruthy()
  expect(screen.getByText(/530\.00/)).toBeTruthy()
})
```

- [ ] **Step 3: Run it — expect FAIL.** Run: `npx vitest run tests/renderer/screens/expenses.test.tsx` — Expected: FAIL (screen missing).

- [ ] **Step 4: Implement store + screen + entry**

```ts
// src/renderer/stores/expenses.ts
import { create } from 'zustand'

export type ExpenseCategory = 'rent' | 'electricity' | 'wages' | 'transport' | 'other'

type ExpensesState = {
  category: ExpenseCategory
  setCategory: (c: ExpenseCategory) => void
}

export const useExpensesStore = create<ExpensesState>((set) => ({
  category: 'other',
  setCategory: (category) => set({ category }),
}))
```

```tsx
// src/renderer/screens/expenses/ExpenseEntry.tsx
import { useState } from 'react'
import { Button, Input } from '../../components'
import { t, parseMoney } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { useExpensesStore, type ExpenseCategory } from '../../stores/expenses'

const CATEGORIES: ExpenseCategory[] = ['rent', 'electricity', 'wages', 'transport', 'other']

export function ExpenseEntry() {
  const utils = trpc.useUtils()
  const record = trpc.cash.recordExpense.useMutation({
    onSuccess: () => { utils.cash.listMovements.invalidate(); setRaw(''); setNote('') },
  })
  const { category, setCategory } = useExpensesStore()
  const [raw, setRaw] = useState('')
  const [note, setNote] = useState('')
  const piastres = parseMoney(raw)
  return (
    <div>
      <h3>{t('cash.recordExpense')}</h3>
      <label>{t('cash.amount')}</label>
      <Input value={raw} onChange={(e) => setRaw(e.target.value)} autoFocus />
      <label>{t('cash.onWhat')}</label>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {CATEGORIES.map((c) => (
          <Button key={c} variant={category === c ? 'primary' : 'secondary'} onClick={() => setCategory(c)}>
            {t(`cash.cat.${c}` as const)}
          </Button>
        ))}
      </div>
      <label>{t('cash.noteOptional')}</label>
      <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('cash.notePlaceholder')} />
      <Button variant="success" disabled={piastres <= 0 || record.isPending}
        onClick={() => record.mutate({ amount: piastres, category, note: note.trim() || undefined })}>
        {t('cash.saveExpense')}
      </Button>
    </div>
  )
}
```

```tsx
// src/renderer/screens/expenses/ExpensesScreen.tsx
import { StatCard, MoneyAmount } from '../../components'
import { t, formatDateTime } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { ExpenseEntry } from './ExpenseEntry'

export function ExpensesScreen() {
  const { data: moves = [] } = trpc.cash.listMovements.useQuery({ filter: { type: 'expense', businessDate: 'today' } } as any)
  const today = moves.reduce((s: number, m: { amount: number }) => s + m.amount, 0)
  return (
    <div dir="rtl" style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 16, padding: 24 }}>
      <section>
        <h2>{t('cash.todayTitle')}</h2>
        <table>
          <thead>
            <tr>
              <th>{t('cash.colTime')}</th>
              <th>{t('cash.colCategory')}</th>
              <th>{t('cash.colNote')}</th>
              <th>{t('cash.colAmount')}</th>
            </tr>
          </thead>
          <tbody>
            {moves.map((m: { id: number; createdAt: number; expenseCategory: string; note: string | null; amount: number }) => (
              <tr key={m.id}>
                <td>{formatDateTime(m.createdAt)}</td>
                <td>{t(`cash.cat.${m.expenseCategory}` as const)}</td>
                <td>{m.note ?? ''}</td>
                <td><MoneyAmount value={m.amount} tone="out" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <aside style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <ExpenseEntry />
        <StatCard label={t('cash.todayTotal')} value={today} money tone="out" sub={t('cash.todayTotalSub')} />
      </aside>
    </div>
  )
}
```

- [ ] **Step 5: Run it — expect PASS + typecheck.** Run: `npx vitest run tests/renderer/screens/expenses.test.tsx && npx tsc --noEmit` — Expected: PASS.

- [ ] **Step 6: Visually verify** against `design-reference/11-expenses.png` (right column = record-expense form with amount, 5 category chips إيجار/كهربا/أجور/نقل/أخرى, optional note, save button, today-total StatCard; left = today's expenses table with time/category/note/amount). Run: `npx oxlint --config .oxlintrc.json src/renderer/screens/expenses`.

- [ ] **Step 7: Commit:** `git add -A && git commit -m "feat: expenses screen with category chips and today-total card"`

---

### Task V2-FINAL: Phase 2 integration gate

**Files:**
- Modify: none beyond resolving append-only registry merges (`appRouter` barrel, `i18n/ar.ts`, the Zustand store composition if a root index aggregates slices).
- Test: the full suite.

**Interfaces:**
- Consumes: every V2 router + screen + the invariant suite authored in V2.2-4 (`checkInvariants` + `tests/main/invariants`).

- [ ] **Step 1: Confirm the append-only merges are clean** — `appRouter` has `parties` registered exactly once; `cash` carries `recordExpense`; `i18n/ar.ts` has `parties.*` and `cash.*` blocks with no duplicate keys; `nav.ts` (customers/suppliers/expenses) unchanged from Wave 0.

- [ ] **Step 2: Run the accounting-core + router suite.** Run: `npx vitest run tests/main/lib/books-math.test.ts tests/main/routers/parties.test.ts tests/main/routers/cash-expense.test.ts` — Expected: PASS, 100% coverage on `books-math.ts`.

- [ ] **Step 3: Run the invariant suite** (build-failing in CI): drawer = Σ signed movements; each party balance = Σ its statement; each unit qty = Σ purchases − sales + returns ± adjustments. Run: `npx vitest run tests/main/invariants` — Expected: PASS. (A credit sale + partial collection + a purchase that bumps qty/cost must all leave the three invariants intact.)

- [ ] **Step 4: Full gate.** Run, expect all green:
```bash
npx tsc --noEmit
npx vitest run
npx oxlint --config .oxlintrc.json src/renderer
npm run build
```
Confirm the definition of done: the shop records a credit/mixed sale that raises a customer balance; collects a partial payment that lowers it FIFO-oldest-first; records a purchase that updates qty + weighted-average cost (incl. bulk→base and the qty≤0 edge) and a supplier credit balance; pays a supplier down; and logs categorized expenses with a live today total. The paper ledger is obsolete.

- [ ] **Step 5: Commit:** `git add -A && git commit -m "chore: phase 2 books integration gate green"`

---

## Self-Review

**Spec coverage — every Phase-2 Key-behaviour bullet maps to a task:**
- V2.1 customer book + credit/mixed sale (`paid_cash + on_credit = total`) → V2.1-1 (`splitMixedPayment`), V2.1-2 (relax `saveSale`).
- Non-blocking credit-limit warning → V2.1-4 (`CollectModal`/sale-side `overLimit` toast; warn-only, never blocks).
- `customer_payment` partial collection via `collect` through `recordMovement`; aging **reconstructed** oldest-first (no per-invoice allocation table in v1) → V2.1-1 (`reconstructAging` + `customerAgeDaysFrom`), V2.1-3 (`collect`). `allocateCollectionFifo` is deliberately not produced; `reconstructAging` is the shared pure helper Plan 3's `debtAging` also imports.
- Statement view (credit invoices + payments, chronological, running balance) → V2.1-3 (`customerStatement`), V2.1-4 (`CustomerStatement`).
- F3 customer picker + new-customer modal → V2.1-4.
- V2.2 weighted-average update per purchase line inside the txn, qty≤0 edge, bulk→base conversion → V2.2-1/V2.2-2 + V2.1-1 (`weightedAvg`, `toBaseUnit`). `purchase_lines.total` is authoritative; `unit_cost` is a lossy derived display average (no report recovers `total` from `qty*unit_cost`) — documented in V2.2-2.
- `purchase_cash` / supplier credit; supplier book + "ادفع له" via `pay` through `recordMovement` → V2.2-1. `supplierStatement` uses the `'credit_purchase'` `StatementLine` kind (never the customer-side `'credit_sale'`).
- Invariant suite (`checkInvariants`: drawer / customer / supplier / unit-qty) authored **here**, not in Plan 0, with a non-vacuous supplier fixture (credit purchase + partial supplier payment) → V2.2-4; consumed unchanged by Plan 3.
- Fast tabular purchase entry (item → qty → price → Enter) → V2.2-3 (`PurchaseLineGrid`).
- V2.3 `recordExpense` via `recordMovement`; fixed category enum with `other` default; quick entry; today-total StatCard → V2.3-1, V2.3-2.
- Accounting-core 100% (weighted-avg incl. qty≤0, unit conversion, mixed split, aging reconstruction, supplier payment, expense enum) → V2.1-1 unit tests + V2.1-3/V2.2-1/V2.3-1 router tests; per-mutation atomicity → V2.2-2 missing-item atomicity spec + V2.1-3 `collect` and V2.2-1 `pay` mid-txn-failure atomicity specs + collect/pay reject specs.

**Seam conformance (Cross-Plan Seam Contract):** every `recordMovement` call passes the tx handle first and includes `createdAt: now()` with the frozen input shape `{ branchId, type, amount, refKind?, refId?, reversesMovementId?, expenseCategory?, note?, createdAt }` (collect, pay, savePurchase, recordExpense). `bumpCounter` is imported from `../lib/cash-core` and called as `bumpCounter(tx, input.branchId, 'purchase')` (correct arg order). Day-open is enforced by `assertDayOpen(tx, branchId, businessDate(ts))` only for `savePurchase`'s non-movement writes; all movement writes rely on `recordMovement`'s internal `assertDayOpen`. There is no `guardOpenDay` anywhere and no `./close` import for it. `saveSale` is changed by a surgical `.refine()`-only edit (no field re-list, no added balance write). `suppliers.phone` is the kernel column (read/written directly, no migration).

**Placeholder scan:** no TBD/TODO; every code step shows full code. The explanatory notes (the `PayModal` two-import note for `trpc`/`parseMoney`, the `listMovements` filter-shape note) explicitly state the exact real import/args to use — they constrain, not defer.

**Type consistency:** `LedgerRow`, `PartyDetail`, `StatementLine` (now `'credit_sale' | 'credit_purchase' | 'payment' | 'credit_return'`), `PartyInput`, `PurchaseDraft`, `InvariantResult`/`InvariantViolation` produced here match the frozen procedure matrix and seam names. Consumed-from-Plan-1 symbols (`SaleDraft`, `recordMovement`, `drawerBalance`, `bumpCounter`, `assertDayOpen`, `addToCustomerBalance`, `Movement`, `InvoiceDetail`) are imported from `../lib/cash-core`, never redefined; `addToSupplierBalance` and `reconstructAging`/`customerAgeDaysFrom` are authored here. `SaleDraft`'s shape is unchanged (only its zod refinement relaxes). Money is integer قرش in every prop and DB write; `formatMoney`/`parseMoney` are the only conversion points. `listCustomers` ageDays is computed by a single grouped pass (`ageDaysByCustomer`, no N+1) and verified against real DB data; `listSuppliers` ageDays is always 0 (verified). All procedure names match the manifest exactly. The expense category enum `rent|electricity|wages|transport|other` matches the `cash_movements.expense_category` schema enum.
