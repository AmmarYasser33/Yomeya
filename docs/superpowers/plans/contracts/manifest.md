# Yomeya — Frozen Contract Manifest (Wave-0 exit artifact)

This is the produced output of Plan 00 (kernel), Task 15. It freezes the **public tRPC
surface** every later plan builds against. Plans 1–4 **implement these exact procedure names,
input shapes, output shapes, and error keys** and may refine internals, but **must not invent,
rename, or re-shape a public procedure** without amending this file first.

Authority: this manifest is subordinate to the behaviour spec [yomeya-product-plan.md](../../../yomeya-product-plan.md)
and the design/product docs [PRODUCT.md](../../../PRODUCT.md) / [DESIGN.md](../../../DESIGN.md). Where the running
code and this manifest disagree, the **code is truth** — reconcile this file to it (CLAUDE.md doc-sync rule).

## How to read this

- **Domain routers** are registered on the `appRouter` barrel (`src/main/trpc/router.ts`) as
  `settings`, `pos`, `inventory`, `parties`, `cash`, `close`, `reports`. **Service routers** are
  registered as `backup`, `printing`, `license`, `updater`.
- `*` after a procedure name marks a **protected** procedure — it requires a valid unlock token
  (`protectedProcedure`). Protected is enforced only once a PIN is configured (optional-PIN model,
  ق-14): until then every protected procedure is open, which is what makes the first `setPin`
  reachable without a token. The session token is held **Main-side** (`getActiveToken()` in
  `src/main/auth/tokens.ts`, read by `createContext`) because electron-trpc 0.7.1 carries no
  per-request token; single-window v1 makes a single active session correct.
- **Input** is the zod schema the procedure validates. **Output** is the resolved shape (the wire
  type, after superjson). Money is **`INTEGER` قرش** everywhere; time is **`INTEGER` unix-ms UTC**.
- **Errors** lists the `messageKey`s a procedure may throw via `appError(code, messageKey, details?)`.
  Every error crosses the wire in the unified envelope `data.app = { code, messageKey, details }`
  with `code ∈ {VALIDATION, LOCKED, NOT_FOUND, CONFLICT, INTERNAL}`. zod input failures surface as
  `BAD_REQUEST` with the field's `message` (the `*.errors.*` / `*.unbalanced` keys below).
- **i18n** is the typed namespace the domain owns in `src/renderer/i18n/ar.ts` (append-only). Shared
  namespaces `nav.*`, `common.*`, and `auth.*` (incl. `auth.locked`) are cross-cutting.

## tRPC primitive seam (frozen)

`src/main/trpc/trpc.ts` is the primitives base (the `initTRPC` instance + `router`,
`publicProcedure`, `protectedProcedure`) and imports **no** routers. **Every sub-router imports its
primitives from `../trpc/trpc`** — not from the barrel `../trpc/router`, which imports the
sub-routers (importing the barrel from a sub-router is a load-order cycle: the primitive bindings are
still in their temporal dead zone when the sub-router body builds its `router({...})`). `src/main/trpc/router.ts`
is the **aggregation barrel only**: it imports every sub-router, assembles `appRouter = router({ … })`,
re-exports the primitives from `./trpc` for convenience, and exports `type AppRouter` +
`createCaller(ctx)`. Tests and type-only consumers import `createCaller` / `AppRouter` from
`../trpc/router`.

---

## settings — `appRouter.settings` (the worked example) · i18n `settings.*`, `auth.*`

Owner: Plan 00 (this task). Storage: `settings['shop'] = JSON.stringify({ name, phone?, address?, taxId?, commercialReg? })`
(the exact shape `printing.readShop` and the first-run wizard parse via a shared accessor);
`settings['pin'] = hashPin(pin)` (`scryptSync`, `salt:hex`).

| Procedure | Input (zod) | Output | Errors |
| --- | --- | --- | --- |
| `getShop()` | — | `Shop = { name: string; phone?: string; address?: string; taxId?: string; commercialReg?: string }` (a missing row yields `{ name: '' }`) | — |
| `setShop(...)` `*` | `{ name: string; address?: string; phone?: string; taxId?: string; commercialReg?: string }` | `void` | `auth.locked` |
| `unlock({pin})` | `{ pin: string }` | `{ token: string }` (also set as the Main-side active session) | `auth.locked` (wrong PIN **or** lockout window active) |
| `setPin({pin})` `*` | `{ pin: string }` | `void` | `auth.locked` (only after a PIN already exists) |
| `lock()` | — | `void` | — |

Notes: `unlock` checks `isLockedOut()` first; on mismatch/lockout it calls `registerAttempt(false)`
and throws `appError('LOCKED','auth.locked')`; on success `registerAttempt(true)`, `issueToken()`,
`setActiveToken(token)`. `setPin` is protected, so the **first** PIN is settable without a token
(books are still open); every later change requires an unlock token. `lock` is the inverse of
`unlock`: **public** (locking never needs a token) and calls `clearActiveSession()` to revoke the
active session, so protected procedures re-lock on the next request — a renderer-only "lock" leaves
the token valid for its full TTL and is cosmetic.

---

## pos — `appRouter.pos` · i18n `pos.*`

Owner: Plan 1 (`saveSale` credit branch relaxed by Plan 2; `pos.errors.creditNeedsCustomer` appended by Plan 2).
`searchItems` / draft procedures are **public** (the POS screen reads them before any lock applies);
the sale/return writers are **public** in Plan 1's file too (they run on the open till) — none are `*`.

| Procedure | Input (zod) | Output | Errors |
| --- | --- | --- | --- |
| `searchItems({q})` | `{ q: string }` | `ItemHit[]` | — |
| `saveSale(SaleDraft)` | `SaleDraft` (below) | `{ invoice: InvoiceDetail }` | `pos.errors.unbalanced`, `pos.errors.creditNeedsCustomer` (Plan 2), `pos.itemMissing`, `pos.variantMissing` |
| `saveReturn(ReturnDraft)` | `ReturnDraft` (below) | `{ invoice: InvoiceDetail }` | `pos.emptyReturn`, `pos.returnOverCap`, `pos.invoiceMissing` |
| `getInvoice({id})` | `{ id: number⁺ }` | `InvoiceDetail` | `pos.invoiceMissing` |
| `findReturnable({q})` | `{ q: string }` | `InvoiceDetail[]` | — |
| `getDraft()` | — | `SaleDraft \| null` | — |
| `setDraft(SaleDraft)` | `SaleDraft` | `void` | — |
| `clearDraft()` | — | `void` | — |

```ts
SaleLineDraft = { itemId?: number; variantId?: number; description?: string; qty: number; unitPrice: number } // item/variant lines may also carry a display `description`; saveSale persists exactly one target (variant > item > free), so the invoice line always has one
SaleDraft = { branchId: number; customerId?: number; onCredit: number; paidCash: number;
              discountKind?: 'amount'|'percent'; discountValue?: number; lines: SaleLineDraft[] }
              // body enforces paidCash + onCredit === total → pos.errors.unbalanced
              // Plan 1 .refine: onCredit === 0 && customerId == null; Plan 2 relaxes to onCredit>0 ⇒ customerId != null
ReturnLineDraft = { itemId?: number; variantId?: number; description?: string; qty: number } // qty POSITIVE; stored negative
ReturnDraft = { branchId: number; refInvoiceId?: number; lines: ReturnLineDraft[]; freeLines?: ReturnFreeLine[] }
ReturnFreeLine = { description: string; qty: number; unitPrice: number }
ItemHit = { kind: 'item'|'variant'; itemId: number; variantId: number|null; name: string; size: string|null; color: string|null; price: number; costAvg: number; qty: number; barcode: string|null } // size/color set on variant hits so pickers can tell variants of one model apart
InvoiceDetailLine = { id: number; itemId: number|null; variantId: number|null; description: string|null; qty: number; unitPrice: number; unitCost: number; total: number; name: string }
InvoiceDetail = { id: number; no: number; kind: 'sale'|'return'; refInvoiceId: number|null; customerId: number|null;
                  subtotal: number; discountKind: 'amount'|'percent'|null; discountValue: number|null;
                  total: number; paidCash: number; onCredit: number; createdAt: number; lines: InvoiceDetailLine[] }
```

---

## inventory — `appRouter.inventory` · i18n `inventory.*` (all `*`)

Owner: Plan 1.

| Procedure | Input (zod) | Output | Errors |
| --- | --- | --- | --- |
| `listItems({filter?})` `*` | `{ filter?: string }` | `ItemRow[]` | — |
| `getItem({id})` `*` | `{ id: number⁺ }` | `ItemDetail` | `inventory.itemMissing` |
| `createItem(ItemInput)` `*` | `ItemInput` (below) | `{ id: number }` | `inventory.targetRequired` |
| `updateItem(ItemPatch)` `*` | `ItemPatch` (below) | `void` | `inventory.itemMissing` |
| `createModel(ModelWizard)` `*` | `ModelWizard` (below) | `{ id: number; variantCount: number }` | — |
| `listVariants({itemId})` `*` | `{ itemId: number⁺ }` | `Variant[]` | `inventory.itemMissing` |
| `adjustStock(AdjustInput)` `*` | `AdjustInput` (below) | `{ id: number }` | `inventory.targetRequired`, `inventory.itemMissing`, `inventory.variantMissing` |

```ts
ItemRow = { id: number; name: string; type: 'simple'|'model'; unit: string; price: number; costAvg: number; qty: number; reorderLevel: number; isActive: boolean; lowStock: boolean }
Variant = { id: number; itemId: number; size: string|null; color: string|null; barcode: string|null; price: number; costAvg: number; qty: number; reorderLevel: number|null; lowStock: boolean }
ItemDetail = ItemRow & { searchName: string; bulkUnit: string|null; bulkFactor: number|null; barcode: string|null; variants: Variant[] }
ItemInput = { name: string; unit: string; price: number; costAvg?: number; qty?: number; reorderLevel?: number; barcode?: string; bulkUnit?: string; bulkFactor?: number }
ItemPatch = { id: number; name?: string; price?: number; reorderLevel?: number; barcode?: string; isActive?: boolean }
ModelWizard = { name: string; unit: string; price: number; sizes: string[]; colors: string[]; reorderLevel?: number;
                overrides?: { size: string; color: string; priceOverride?: number; barcode?: string }[] }
AdjustInput = { itemId?: number; variantId?: number; qtyDelta: number; reason: 'damage'|'count'|'other'; note?: string } // exactly one of itemId/variantId
```

---

## parties — `appRouter.parties` · i18n `parties.*` (all `*`)

Owner: Plan 2 (customers + suppliers + purchases live in one `partiesRouter`).

| Procedure | Input (zod) | Output | Errors |
| --- | --- | --- | --- |
| `listCustomers()` `*` | — | `LedgerRow[]` (debtor ledger: balance > 0) | — |
| `listCustomerOptions()` `*` | — | `PartyOption[]` (ALL customers — picker source) | — |
| `getCustomer({id})` `*` | `{ id: number⁺ }` | `PartyDetail` | `parties.errors.customerNotFound` |
| `createCustomer(PartyInput)` `*` | `PartyInput` (below) | `{ id: number }` | — |
| `customerStatement({id})` `*` | `{ id: number⁺ }` | `StatementLine[]` | `parties.errors.customerNotFound` |
| `collect({customerId,amount,note?})` `*` | `{ customerId: number⁺; amount: number⁺; note?: string }` | `{ movementId: number }` | `parties.errors.customerNotFound`, `cash.positiveAmount` |
| `listSuppliers()` `*` | — | `LedgerRow[]` (payable ledger: balance > 0) | — |
| `listSupplierOptions()` `*` | — | `PartyOption[]` (ALL suppliers — picker source) | — |
| `getSupplier({id})` `*` | `{ id: number⁺ }` | `PartyDetail` | `parties.errors.supplierNotFound` |
| `createSupplier(PartyInput)` `*` | `PartyInput` | `{ id: number }` | — |
| `supplierStatement({id})` `*` | `{ id: number⁺ }` | `StatementLine[]` | `parties.errors.supplierNotFound` |
| `pay({supplierId,amount,note?})` `*` | `{ supplierId: number⁺; amount: number⁺; note?: string }` | `{ movementId: number }` | `parties.errors.supplierNotFound`, `cash.positiveAmount` |
| `savePurchase(PurchaseDraft)` `*` | `PurchaseDraft` (below) | `{ purchase: { id: number; no: number } }` | `parties.errors.unbalanced`, `parties.errors.creditNeedsSupplier`, `parties.errors.lineTarget`, `parties.errors.itemNotFound`, `parties.errors.variantNotFound` |

```ts
LedgerRow = { id: number; name: string; balance: number; phone: string|null; ageDays: number; lastNote: string|null } // listCustomers/listSuppliers = debtor/payable ledgers (balance > 0)
PartyOption = { id: number; name: string; phone: string|null; balance: number } // listCustomerOptions/listSupplierOptions = ALL parties, for pickers (a new zero-balance party must be selectable)
PartyDetail = { id: number; name: string; phone: string|null; creditLimit: number|null; balance: number; notes: string|null }
StatementLine = { ts: number; kind: 'credit_sale'|'credit_purchase'|'payment'|'credit_return'; label: string; amount: number; runningBalance: number }
PartyInput = { name: string; phone?: string; creditLimit?: number; notes?: string }
PurchaseLine = { itemId?: number; variantId?: number; qty: number⁺; lineTotal: number≥0 } // exactly one of itemId/variantId
PurchaseDraft = { branchId: number⁺; supplierId?: number⁺; lines: PurchaseLine[] (min 1); total: number≥0; paidCash: number≥0; onCredit: number≥0 }
              // .refine: paidCash + onCredit === total (parties.errors.unbalanced); onCredit === 0 || supplierId != null (parties.errors.creditNeedsSupplier)
```

Debt model (no per-invoice allocation table): `collect` records one `customer_payment` movement and
reduces `customers.balance`; aging is **reconstructed** (not allocated) by the shared pure
`reconstructAging` in `src/main/lib/books-math.ts` (owned by Plan 2, consumed by Plan 3's `debtAging`).
Invariant: `customers.balance = Σ on_credit charges − Σ customer_payment` (return invoices' negative
`on_credit` count as negative charges in both invariant and aging).

---

## cash — `appRouter.cash` · i18n `cash.*` (all `*`)

Owner: Plan 1 (`recordExpense` **appended** by Plan 2 — same file, append-only). The shared
transaction helper `recordMovement(tx, input)` (in `src/main/lib/cash-core.ts`) is never day-gated —
selling and closing are never blocked by a prior close.

| Procedure | Input (zod) | Output | Errors |
| --- | --- | --- | --- |
| `listMovements({filter?})` `*` | `{ filter?: string }` | `Movement[]` | — |
| `drawerBalance()` `*` | — | `{ piastres: number }` | — |
| `deposit({amount,note?})` `*` | `{ amount: number⁺; note?: string }` | `{ id: number }` (writes `type='opening_deposit'`) | — |
| `ownerDraw({amount,note?})` `*` | `{ amount: number⁺; note?: string }` | `{ id: number }` | — |
| `recordExpense({amount,category,note?})` `*` | `{ amount: number⁺; category: 'rent'\|'electricity'\|'wages'\|'transport'\|'other' (default 'other'); note?: string }` | `{ id: number }` | — |
| `reverse({movementId,note})` `*` | `{ movementId: number⁺; note: string (min 1) }` | `{ id: number }` | `cash.movementMissing`, `cash.reversalNote`, `cash.reversalSign` |

```ts
Movement = { id: number; type: MovementType; amount: number; refKind: string|null; refId: number|null;
             reversesMovementId: number|null; expenseCategory: string|null; note: string|null;
             dayCloseId: number|null; createdAt: number; runningBalance: number }
MovementType = 'sale_cash'|'customer_payment'|'opening_deposit'|'purchase_cash'|'supplier_payment'|'expense'|'owner_draw'|'return_refund'|'close_adjustment'
```

`Movement` (with `runningBalance`) is Plan 1's ledger view and is **distinct** from Plan 3's
`CashStatementRow` — never reuse the bare name across the two. Also possible: `cash.counterMissing`
(`INTERNAL`) from the gapless-counter helper.

**Cash sign convention (Plan 1, binding for Plans 2–3).** `cash_movements.amount` is stored as a POSITIVE
magnitude for regular movements (NEGATIVE only for reversals and `close_adjustment`; enforced by the
`mv_signed` CHECK). The cash DIRECTION is derived from the TYPE, not the stored sign. `cash-core` exports the
single source of truth: `OUTFLOW_TYPES` (`purchase_cash`, `supplier_payment`, `expense`, `owner_draw`,
`return_refund`) and `signedAmount(type, amount)` (negates outflow types). Any drawer balance, running
balance, or close ins/outs computation MUST use these — **never a naive `Σ amount`** over mixed-direction
rows (that double-counts outflows). `drawerBalance` (SQL) and Plan 2/3 JS recomputations both consume them.

---

## close — `appRouter.close` · i18n `close.*` (all `*`)

Owner: Plan 1.

| Procedure | Input (zod) | Output | Errors |
| --- | --- | --- | --- |
| `getExpected()` `*` | — | `{ opening: number; expected: number; breakdown: { in: number; out: number } }` | — |
| `closeDay({counted,note?})` `*` | `{ counted: number≥0; note?: string }` | `{ dayClose: DayClose; summary: SessionSummary; backup: { ok: boolean; at: number\|null } }` (the close also takes a backup to every local destination — a failed copy is reported in `backup`, never raised; a non-zero diff writes a `close_adjustment` movement; note required when present; a repeat close the same calendar day is allowed and opens at the prior counted — sessions, not one-per-day) | — |
| `lastClose()` `*` | — | `DayClose \| null` | — |

```ts
DayClose = { id: number; businessDate: string; opening: number; expected: number; counted: number; diff: number; note: string|null; createdAt: number }
```

`closeDay` runs a **light** inline drawer check (drawer === Σ signed movements for the branch) and
writes the result to `app_meta.last_close_invariant_ok` / the snapshot manifest. The full
`checkInvariants` suite is Plan 2's (`src/main/lib/invariants.ts`), consumed by Plan 3.

---

## reports — `appRouter.reports` · i18n `reports.*` (all `*`)

Owner: Plan 3 (thin tRPC wrappers over the pure `src/main/reports/engine.ts`).

| Procedure | Input (zod) | Output | Errors |
| --- | --- | --- | --- |
| `daySummary({date?})` `*` | `{ date?: string }` (defaults to today's business date) | `DaySummary` | — |
| `monthlyPnl({month})` `*` | `{ month: string }` (`YYYY-MM`) | `Pnl` | — |
| `topItems({period})` `*` | `{ period: ReportPeriod }` | `TopItemsResult` | — |
| `lowStock()` `*` | — | `LowStockRow[]` (variant-granular) | — |
| `debtAging()` `*` | — | `AgingRow[]` (oldest-first) | — |
| `cashStatement({filter})` `*` | `{ filter: { fromMs?: number; toMs?: number; type?: string } }` | `CashStatementRow[]` | — |
| `exportCsv({report,period,dir})` `*` | `{ report: ReportName; period: ReportPeriod; dir: string }` (`dir` from a Main save dialog) | `{ path: string }` | `reports.exportFailed` |

```ts
ReportName = 'daySummary'|'monthlyPnl'|'topItems'|'lowStock'|'debtAging'|'cashStatement'
ReportPeriod = { kind:'day'; date:string } | { kind:'month'; month:string } | { kind:'range'; fromMs:number; toMs:number }
DaySummary = { date:string; sales:number; invoiceCount:number; grossProfit:number; newCredit:number; expenses:number; cashIn:number; cashOut:number; drawerBalance:number }
Pnl = { month:string; sales:number; cogs:number; grossProfit:number; expenses:number; shrinkage:number; netProfit:number; ownerDraw:number; provisionalCount:number; provisionalSubtotal:number }
TopItemRow = { itemId:number; name:string; qtySold:number; salesTotal:number }
MarginRow = { itemId:number; name:string; margin:number; qtySold:number }
TopItemsResult = { bySales: TopItemRow[]; byMargin: MarginRow[]; provisionalCount:number }
LowStockRow = { level:'item'|'variant'; itemId:number; variantId:number|null; name:string; qty:number; reorderLevel:number }
AgingRow = { customerId:number; name:string; balance:number; oldestUnpaidMs:number|null; ageDays:number }
CashStatementRow = { id:number; type:string; amount:number; signed:number; note:string|null; expenseCategory:string|null; reversesMovementId:number|null; createdAt:number }
```

`monthlyPnl`/`topItems` surface the count/flagged subtotal of `provisional_cost` lines (cost snapshot
taken at stock ≤ 0) rather than silently distorting margin.

---

## services / backup — `appRouter.backup` · i18n `backup.*` (all `*`)

Owner: Plan 1. Engine seam (frozen two-arg signatures, `src/main/services/backup/snapshot.ts`):
`takeSnapshot(db, destPath) → { path; manifest: BackupManifest }`,
`restoreSnapshot(livePath, snapshotPath): Promise<void>` (the destructive swap),
`readManifest(snapshotPath) → BackupManifest`. Consumers bind `db`/`livePath`/`destPath` at the
wiring site (Plan 4's updater rollback adapts the same engine — never forks it).

| Procedure | Input (zod) | Output | Errors |
| --- | --- | --- | --- |
| `status()` `*` | — | `{ lastOk: number\|null; pillStatus: 'ok'\|'stale'; lastTime: string\|null }` | — |
| `snapshotNow()` `*` | — | `{ local: string; usb: string\|null }` | — |
| `listSnapshots()` `*` | — | `{ path: string; manifest: BackupManifest }[]` | — |
| `restore({path,confirm?})` `*` | `{ path: string; confirm?: boolean }` | `{ previewed: BackupManifest }` (no `confirm`) \| `{ restored: true }` (`confirm: true` → closes the live handle, destructive swap) | `backup.restorePathInvalid` (path must resolve INSIDE the managed backup root), `backup.snapshotMissing`, `backup.manifestMissing` |
| `drill()` `*` | — | `{ manifest: BackupManifest }` | `backup.noSnapshots`, `backup.snapshotMissing` |

```ts
BackupManifest = { schemaVersion: number; lastInvoiceNo: number; invoiceCount: number; lastCloseDate: string|null; createdAt: number }
```

---

## services / printing — `appRouter.printing` · i18n `printing.*` (`testPage`/`getPrinters` `*`; `printReceipt` **public**)

Owner: Plan 4. `makePrintingRouter(deps)` is a factory so tests inject fake deps; `printReceipt`
never rejects on a printer fault — it returns `{ ok: false, via: 'none' }`. **`printReceipt` is PUBLIC**
(reconciled 2026-06-30): selling is public under the sell-anytime model, so a cashier in sales-only
mode must be able to print/reprint a receipt without unlocking the books — it only reads an existing
invoice + shop name + printer config. `testPage`/`getPrinters` stay protected (Settings-only).

| Procedure | Input (zod) | Output | Errors |
| --- | --- | --- | --- |
| `printReceipt({invoiceId})` | `{ invoiceId: number }` | `{ result: PrintResult }` | `printing.invoiceNotFound` |
| `testPage()` `*` | — | `{ result: PrintResult }` | — |
| `getPrinters()` `*` | — | `{ printers: string[] }` | — |

```ts
PrintResult = { ok: boolean; via: 'primary'|'fallback'|'none' }
```

---

## services / license — `appRouter.license` · i18n `license.*` (all **public**)

Owner: Plan 1 creates `licenseRouter` with `trialState()` and registers `license` **once**. Plan 4
**extends the same router in place** — appends `status()`, `deviceCode()`, `activate(...)` — and does
**not** create `routers/license.ts` and does **not** re-register. **Implementation note (2026-06-30):**
`licenseRouter` is a plain `const router({...})`, NOT a `makeLicenseRouter(deps)` factory; the
license-verify deps are injected via a module-level `__setLicenseDeps(...)` setter (mirroring the
existing `__setSignedStore`), and `now`/`TRIAL_DAYS` are non-injectable. All four procedures are
**public** (the owner must reach activation/trial state before unlocking the books); `status().mode`
is **derived** from `trialState()`, not a second trial computation.

| Procedure | Input (zod) | Output | Errors |
| --- | --- | --- | --- |
| `trialState()` | — | `TrialState` | — |
| `status()` | — | `LicenseStatus` | — |
| `deviceCode()` | — | `{ code: string }` | — |
| `activate({licenseFile})` | `{ licenseFile: string }` | `{ result: 'ok' }` | `license.malformed`, `license.wrongDevice`, `license.expired`, `license.invalid` |

```ts
TrialState = { firstRunAt: number; daysLeft: number; expired: boolean; clockRolledBack: boolean; readOnly: boolean } // firstRunAt = max(db, signedStore); readOnly = expired || clockRolledBack
LicenseStatus = { activated: boolean; mode: 'active'|'trial'|'readonly'; fingerprint: string; expiresAt: number|null }
```

The renderer's `useAppStore.readOnly` reads `trialState().readOnly` (Plan-1 baseline). **Plan 4 refines
this** to track `status().mode === 'readonly'`, so a valid stored license overrides an expired trial
(an activated owner past day 30 is not blocked).

---

## services / updater — `appRouter.updater` · i18n `updater.*` (all `*`)

Owner: Plan 4. `makeUpdaterRouter(updater)` is a factory; `check()` is a **mutation** (it mutates
updater state idle→checking→available), `status()` is a **query** (a pure read) — both `→ UpdaterStatus`.

| Procedure | Input (zod) | Output | Errors |
| --- | --- | --- | --- |
| `check()` `*` (mutation) | — | `UpdaterStatus` | — |
| `status()` `*` (query) | — | `UpdaterStatus` | — |

```ts
UpdaterStatus = { state: 'idle'|'checking'|'available'|'downloading'|'downloaded'|'error'; version?: string; progress?: number; error?: string }
```

Update safety (Plan 4 binds Plan 1's engine, never forks): `installNow` always snapshots first
(refuses the install — `{ ok: false }` — if the snapshot throws), persists the snapshot path to
`app_meta.pending_update_snapshot` before `quitAndInstall`; on next launch the host runs
`runPostUpdateMigration(db, snapshotPath, { restoreSnapshot, migrate })` inside a transaction, rolls
back via `restoreSnapshot` on failure, and clears the key after the result (success or rollback).

---

## Error-key index (every `messageKey` in the surface above)

- **auth**: `auth.locked`
- **pos**: `pos.errors.unbalanced`, `pos.errors.creditNeedsCustomer`, `pos.emptyReturn`, `pos.returnOverCap`, `pos.invoiceMissing`, `pos.itemMissing`, `pos.variantMissing`, `pos.lineMissing`
- **inventory**: `inventory.itemMissing`, `inventory.variantMissing`, `inventory.targetRequired`
- **parties**: `parties.errors.customerNotFound`, `parties.errors.supplierNotFound`, `parties.errors.itemNotFound`, `parties.errors.variantNotFound`, `parties.errors.lineTarget`, `parties.errors.unbalanced`, `parties.errors.creditNeedsSupplier`
- **cash**: `cash.positiveAmount`, `cash.movementMissing`, `cash.reversalNote`, `cash.reversalSign`, `cash.counterMissing`
- **close**: — (no error keys)
- **reports**: `reports.exportFailed`
- **backup**: `backup.noSnapshots`, `backup.snapshotMissing`, `backup.manifestMissing`, `backup.restorePathInvalid`
- **printing**: `printing.invoiceNotFound`
- **license**: `license.malformed`, `license.wrongDevice`, `license.expired`, `license.invalid` (the last three from `activate` on a verify failure)

`number⁺` = `z.number().int().positive()`, `number≥0` = `z.number().int().nonnegative()`.
