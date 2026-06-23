# Yomeya v1 — Build & Execution Spec

| | |
| --- | --- |
| **Topic** | How to build the complete Yomeya v1 app (backend + frontend + services) with agents working in parallel |
| **Status** | Design approved 2026-06-21 — feeds the writing-plans implementation plan |
| **Date** | 2026-06-21 |
| **Nature** | This is a *build/execution* spec. It does **not** redefine product behaviour, data model, or visuals — those live in the canonical sources below and remain authoritative. This spec says **what to build, in what order, by which parallel units, and to what quality bar.** |

> This spec may freely cite the canonical docs and their decision codes (ق-, ت-, §, ث-). **Shipped code may not** — see §3.

---

## 1. Scope

Build the complete **Yomeya v1**: an Arabic-first, fully-offline Windows desktop POS + simple-bookkeeping app (Electron, RTL, single owner-operator). Nine screens, sixteen tables, the three-destination backup engine, thermal printing, offline licensing, and auto-update — delivered across the four canonical phases (Foundation → Books → Understanding → Polish), each meeting its documented definition-of-done.

**Non-goals (stay out of v1, per product-plan §2.5):** employees/roles/shifts, multi-branch UI, VAT & e-receipt wiring, English UI, mobile/sync, manufacturing/recipes, mandatory barcode/scale. The *data* stays branch-ready and the *text* stays dictionary-driven so these remain future-possible without rework (product-plan §2.6).

## 2. Source authority

On any conflict, the higher source wins:

1. `yomeya-product-plan.md` — **behaviour** (decisions ق-1…ق-23)
2. `TECH.md` — **data model + stack + invariants** (ت-1…ت-16, ث-1…ث-4)
3. `DESIGN.md` — **visual / voice / component API** (binding)
4. `ACCOUNTING.md` — reverse-translation + resolved/open review points
5. `design/` prototype + `design-reference/` screenshots — **reference only**; never a source of colours or values

The `design/` prototype fakes its logic (any-4-digit unlock, hardcoded catalog, no persistence, no real double-entry). Re-derive all behaviour from the product plan; reproduce only look/voice/tokens from DESIGN.md; visually verify against `design-reference/`.

## 3. The doc-silence rule (shipped code)

Shipped code and commit messages **must not reference** `DESIGN.md`, `TECH.md`, `ACCOUNTING.md`, `yomeya-product-plan.md`, or any decision code (ق-/ت-/§/ث-). The code stands alone. Comments are **lean** — only the non-obvious earns one (e.g. the largest-remainder discount rounding, the 6am business-day boundary, the qty≤0 weighted-average edge case). No section headers, no "as per spec" notes, no doc cross-references anywhere in `src/`.

---

## 4. Architecture

**Process model (TECH §3, non-negotiable):** Renderer = UI only; Main = all logic, DB, services; Preload = a `contextBridge` exposing only the tRPC bridge. Locked flags: `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, strict CSP `default-src 'self'` (no CDN — all fonts/icons/assets ship inside), zod on every IPC input, `will-navigate` denied + `setWindowOpenHandler` returns deny. Single window; printing runs in a hidden `BrowserWindow`. tRPC errors return the unified envelope `{ code, messageKey, details? }` — `messageKey` resolves to Arabic in the renderer.

**Stack (TECH §2, pre-decided):** Electron 42.x · electron-vite · electron-builder + NSIS + electron-updater · React + TypeScript + Tailwind (RTL) + shadcn/ui · Zustand + TanStack Query · electron-trpc + zod + superjson · better-sqlite3 + Drizzle ORM + drizzle-kit · node-machine-id · Keygen CE (Ed25519) · electron-pos-printer + node-thermal-printer · bwip-js · googleapis · electron-log · Vitest + Playwright. Lockfile committed.

**Repo layout (exactly TECH §4):**
```
src/main/
  index.ts
  db/{schema.ts, client.ts, seed.ts}
  routers/{pos, inventory, parties, cash, close, reports, settings}.ts
  services/{backup/, printing/, license/, updater.ts}
  lib/{money, time, arabic-normalize, keymap}.ts
src/preload/index.ts
src/renderer/{screens/, components/, stores/, i18n/ar.ts}
resources/help-videos/   drizzle/   electron-builder.yml
```
Supplier + purchase handlers live in the parties/suppliers domain (within `parties.ts`, or a dedicated `purchases.ts` if cleaner — without contradicting TECH §4's router-per-domain intent).

**Data model:** 16 tables (TECH §5.3) — `branches, settings, counters, items, variants, customers, suppliers, invoices, invoice_lines, purchases, purchase_lines, cash_movements, day_closes, app_meta, stock_adjustments, backup_queue`. Money = INTEGER قرش (ت-1); time = INTEGER unix-ms UTC (ت-2); derived balances cached inside the same transaction; append-only invoices & movements; WAL + synchronous NORMAL + foreign_keys ON.

**`branch_id` placement (settled for Wave 0).** TECH §1's "on every row" principle is resolved against the concrete §5.3 schema **in favour of the table**: `branch_id` is a **direct column only on the branch-scoped aggregate roots** §5.3 lists — `counters, items, invoices, purchases, cash_movements, day_closes, stock_adjustments` — and **child rows inherit branch through their parent FK** (`variants`→`items`, `invoice_lines`→`invoices`, `purchase_lines`→`purchases`); no redundant column on rows reachable via a parent. Pure key-value/system tables (`settings, app_meta, backup_queue`) are not branch-scoped. `customers`/`suppliers` carry **no** `branch_id` in v1 — consistent with ق-2/§2.6, which scopes *invoices, cash movements, and inventory* to a branch, not parties (a future branches feature adds it by migration).

**The contract layer (what enables parallelism).** Three artifacts, produced in Wave 0, freeze the interfaces every later agent codes against:
- `db/schema.ts` (Drizzle) — all tables + inferred types → the **data contract**.
- tRPC routers' zod input/output schemas → the **IPC contract** (type-safe Main↔Renderer via electron-trpc + superjson).
- `i18n/ar.ts` typed keys → the **text contract** (missing key = build error).

Once these exist, a Main-side router agent and a Renderer-side screen agent for the same domain work concurrently against shared types, never the same files.

---

## 5. Parallelization model

**Approach: kernel-first → phase gates → parallel verticals inside each phase → an early-start lane for kernel-only-dependent infrastructure.**

- **Phases are review gates** (the four canonical milestones). A gate opens only when its definition-of-done is met and all verification gates are green.
- **Verticals run in parallel inside a phase.** Each vertical = one agent-chain owning its own router + screen folder + store slice + i18n keys + tests. Verticals share only the contract layer, not files.
- **Early-infra lane:** modules depending on the kernel but not on the accounting core (the Phase-4 printing / updater, and license after the Phase-1 trial clock) start right after Wave 0 and run alongside Phases 1–3; they integrate at the Phase-4 gate. Several of these also depend on **external ops prerequisites** (Keygen droplet, S3 hosting, Google OAuth, printer hardware, code-signing) tracked in §14 — a vertical's "done" waits on its prerequisite's acceptance check.

**Collision prevention:**
- **Worktree per vertical** — concurrent agents never share a working tree (`using-git-worktrees` / Agent `isolation: "worktree"`).
- **Append-only registries** for the only shared files — `routers/index.ts` barrel, `NAV_ITEMS`, `i18n/ar.ts` index, the Zustand store root, the **settings-screen panel registry** (`screens/settings/panels/*` — each vertical owns its own panel file: `BackupPanel`, `PrinterPanel`, `LicensePanel`, `UpdatePanel`; `ShopData`/`Pin` ship in Wave 0), and the numbered `drizzle/` migrations. Each vertical *appends* its entry; the integration step concatenates. The full schema lands in Wave 0, so verticals rarely touch `schema.ts`; any later change is a new numbered migration.
- **Per-wave integration + review step** — merges worktrees, resolves registry appends, runs the full suite, and confirms the phase's definition-of-done before the gate opens.

**Dependency spine:** `Kernel → P1 ⟶gate⟶ P2 ⟶gate⟶ P3 ⟶gate⟶ P4-finalize → beta`, with the infra lane spanning P1–P3.

---

## 6. Wave 0 — Kernel

Lands first; parallelized across ~3 agents, then converges. Produces the three contracts + the app shell, nothing feature-specific.

- **Backend/DB agent:** full `db/schema.ts` (16 tables + indexes + partial-unique barcodes + CHECKs incl. `paid_cash + on_credit = total` and the signed-movement rule + the single-of-{item_id,variant_id,description} line rule); `client.ts` (pragmas + migration runner + `app_meta.schema_version`); `seed.ts` (default hidden branch, settings, counters); the base v1 drizzle migration; `lib/money.ts` (Intl `ar-EG-u-nu-latn`, قرش integer, `ج.م` suffix), `lib/time.ts` (unix-ms UTC + 6am business-day rule), `lib/arabic-normalize.ts` (`search_name` generation), `lib/keymap.ts`.
- **Backend agent:** tRPC context + unified error envelope + superjson + the preload bridge; `i18n/ar.ts` typed dictionary + `t()` mechanism + money/time formatting hookup; the PIN unlock-token gate scaffolding (scrypt verify in Main + 5-attempt lockout; sensitive routers reject without a valid unlock token — ق-14 / TECH §14).
- **Frontend agent:** design-system migration (6 token CSS files + 12 fonts + 2 logo SVGs + the Windows icon set → renderer), Tailwind RTL (logical properties) + shadcn/ui init, the 16 DESIGN.md components rebuilt on tokens/shadcn, adherence lint wired (`design/_adherence.oxlintrc.json`, fixing its aspirational `index.js` target to a real barrel); the app shell — right Sidebar (9 `NAV_ITEMS`), TopBar (live drawer balance + BackupPill), routing, LockScreen + sale-only mode, Zustand root, and the **settings shell + append-only panel registry** (the `ShopData` and `Pin` panels ship here in Wave 0; every other panel plugs in from its owning vertical).

- **Contract manifest (the procedure matrix) — Wave 0's key output for parallelism:** one published manifest listing, per domain, every router **procedure name**, its **zod input + output schema**, the **error `messageKey`s** it can return, and the **`i18n` key namespace** that domain owns. Vertical agents code against this frozen manifest; changing a published procedure requires a coordinated revision.

**Wave 0 exit (a hard gate — no vertical starts until all pass):** scaffold builds; `tsc --noEmit` clean; schema migrates + seeds; the shell renders RTL with the design tokens; adherence lint runs; **the contract manifest is published & reviewed.**

---

## 7. Phases → verticals

Each vertical re-derives behaviour from the product plan and data shapes from TECH; it never transcribes the prototype's faked logic. "Owns" lists the files a vertical may write (beyond appending to the shared registries).

### Phase 1 — Foundation
*Done when: the shop sells **cash**, closes its day, and its data is safe in three places.*

| Vertical | Owns | Key behaviour |
| --- | --- | --- |
| **V1.1 POS cash sale + return** | `routers/pos.ts`, `screens/sale/`, sale store slice | `saveSale` atomic txn (gapless counter via `UPDATE…RETURNING` inside the txn; cost snapshot per line; stock decrement may go negative w/ non-blocking warning ق-9; quick-sale line cost=0 ق-8; invoice discount ق-10 w/ pro-rata + largest-remainder rounding). Returns (ق-6): new `kind='return'` invoice, snapshot unit_price/unit_cost, `return_refund` cash-out (positive) or reduce customer book; full / partial / invoice-less shapes (DESIGN §6.5). Barcode keyboard-wedge capture; draft-resume (debounced `settings['draft_invoice']`, flush before payment). |
| **V1.2 Inventory** | `routers/inventory.ts`, `screens/inventory/`, inventory store slice | Items simple + "model" with size×color variants (ق-18); base/bulk units w/ conversion (ق-11); stock adjustments w/ reason + `value_delta` snapshot (ق-23). Low-stock at variant level. New-item modal w/ below-cost amber callout. |
| **V1.3 Drawer + day-close** | `routers/cash.ts`, `routers/close.ts`, `screens/drawer/`, `screens/close/` | Cash movements enum (sale_cash, customer_payment, opening_deposit, purchase_cash, supplier_payment, expense, owner_draw, return_refund, close_adjustment); signed reversing correction (`reverses_movement_id` + mandatory note, append-only). Day-close txn: `expected = lastClose.counted + Σin − Σout`, `diff = counted − expected`, link open movements, locked-day guard. 3-step ritual (F9). Deposit / owner-draw / correction modals. |
| **V1.4 Backup engine** *(early-infra)* | `services/backup/`, BackupPill wiring, `screens/settings/panels/BackupPanel.tsx` (restore + restore-drill) | `VACUUM INTO` snapshot + `integrity_check` + `manifest.json`; three destinations (local last-60 / USB last-30 via `Get-Volume` poll / Drive last-30 via `backup_queue`); OAuth loopback + refresh token in `safeStorage`; one-click restore w/ preview + monthly restore-drill. Never `fs.copyFile` an open DB. |
| **V1.5 Trial + clock guard** | trial/clock logic in `services/license/` (trial portion), activation-adjacent state | `first_run_at` + signed copy in `safeStorage`; `last_seen_at` per-minute + rollback detection; read-only mode on trial expiry (selling stops; viewing/reports/export/backup stay open). (Full activation = V4.2.) |

### Phase 2 — Books
*Done when: the paper ledger is obsolete.*

| Vertical | Owns | Key behaviour |
| --- | --- | --- |
| **V2.1 Customers + credit/mixed sale** | parties customer side, `screens/customers/`, customers store slice | Customer book; extend `saveSale` for `on_credit` / mixed (`paid_cash + on_credit = total`); credit-limit warning (non-blocking ق-14/§7.5); `customer_payment` collection (partial = norm); statement view (credit invoices + payments, chronological); F3 customer picker; new-customer modal. |
| **V2.2 Suppliers + purchases** | parties supplier side + purchase handlers, `screens/suppliers/` | Weighted-average cost update per purchase line inside the purchase txn (ق-5/§6.2, round half-up, qty≤0 ⇒ newAvg=inCost); unit conversion to base before averaging; `purchase_cash` / supplier-credit; supplier book + "ادفع له"; fast tabular purchase entry (item → qty → price → Enter). |
| **V2.3 Expenses** | expense handlers in `cash.ts`, `screens/expenses/` | `expense` movements w/ category; quick-entry (amount + category chips + optional note); today-total StatCard. |

### Phase 3 — Understanding
*Done when: "كسبان ولا خسران؟" is answered in <3 clicks.*

| Vertical | Owns | Key behaviour |
| --- | --- | --- |
| **V3.1 The six reports** *(may split into 2 agents: money vs stock/debt)* | `routers/reports.ts`, `screens/reports/` | Six indexed SQL reports, all derived (no stored ledger): day summary · monthly P&L (sales − COGS = gross; − expenses − shrinkage = net; owner-draw a separate line below net) · best-sellers vs best-margin (two columns; quick-sale lines excluded from margin) · printable low-stock/reorder · debt-aging (FIFO-oldest) · cash statement (period + type filter). CSV export per period (e-receipt readiness). |

### Phase 4 — Polish
*Done when: beta-ready, then a 3-shop beta.*

| Vertical | Owns | Key behaviour |
| --- | --- | --- |
| **V4.1 Thermal printing** *(early-infra)* | `services/printing/`, `screens/settings/panels/PrinterPanel.tsx` | HTML→raster receipt (80mm default / 58mm), electron-pos-printer primary + node-thermal-printer fallback, "طباعة تجريبية" test page, optional `ESC p` drawer kick. Print failure is non-blocking (toast; sale already saved). |
| **V4.2 License / activation** *(early-infra, after V1.5)* | full `services/license/`, activation screen, `screens/settings/panels/LicensePanel.tsx` | Ed25519 verify of node-locked signed license; fingerprint = node-machine-id + MAC/volume fallback; activation screen w/ device code + QR; WhatsApp/distributor flow; transfer (deactivate + reissue); local-only check <50ms, no network calls. Keygen CE on a separate VPS droplet (provisioning runbook). |
| **V4.3 Updater** *(early-infra)* | `services/updater.ts`, `screens/settings/panels/UpdatePanel.tsx` | electron-updater generic provider on S3/CloudFront (`latest.yml` no-cache); quiet check on launch + every 6h; user-chosen install (suggest post-close); **mandatory pre-install snapshot hook**; post-update migration in a txn w/ auto-rollback to the pre-update snapshot on failure. |
| **V4.4 Onboarding & support** | `screens/` first-run wizard, F1 overlay, sticker gen | 4-step first-run wizard (shop → opening drawer → top items → printer); F1 contextual help-video overlay (videos bundled in `resources/help-videos/`); barcode sticker generation (bwip-js Code128, if abaya stickers confirmed in beta); one-page printable guide; "send logs to WhatsApp" (electron-log). |

**Undrawn screens needing a design pass first** (DESIGN §6.7): license/activation/trial/clock (V4.2/V1.5), the F1 help overlay (V4.4), and the drawer manual-movement correction modal (V1.3). Each gets a quick adherence-gated design step (UI Designer + `impeccable`/`frontend-design`) before its screen is built. Read-only enforcement reuses the existing sale-only lock visual.

---

## 8. Per-vertical task template

Every vertical agent-chain follows the same shape (writing-plans instantiates this per vertical):

1. **Design pass** *(only for the 3 undrawn screens)* — `impeccable`/`frontend-design` + **UI Designer**, gated by `design/SKILL.md` adherence.
2. **Router (Main), test-first** — `test-driven-development`: Vitest specs *before* the tRPC router (zod-validated, one atomic transaction per money op). **Backend Architect** + **Database Optimizer**.
3. **Screen (Renderer)** — compose the migrated components against the tRPC types + `i18n` keys. **Frontend Developer**; then visually verify against the matching `design-reference/` PNG.
4. **Quality gates** — `clean-code-guard` on the implementation, `test-guard` on the specs, `requesting-code-review` + **Code Reviewer**; **Security Engineer** on anything touching IPC / CSP / license / `safeStorage` / PIN.
5. **Verify & close** — `verification-before-completion`: run the suite, confirm output, *then* claim done.

Parallel dispatch uses `dispatching-parallel-agents` + `using-git-worktrees`.

---

## 9. Conventions & guardrails (lint/CI-enforced)

- Money = INTEGER قرش everywhere; only `lib/money.ts` converts to display. Time = unix-ms UTC; only `lib/time.ts` formats and derives `business_date` — the **6am boundary is computed in the fixed IANA zone `Africa/Cairo`** (DST via the zone DB; not the machine's local TZ, not a hardcoded UTC+2), so the books are deterministic regardless of the device's timezone. **No float in any financial path.**
- **All UI text via typed `i18n` keys** — zero Arabic literals in components; code names English.
- **Lean comments + doc-silent code** (§3).
- Semantic design tokens only (no raw hex/px), the three colour meanings (green=in, red=out/overdue/destructive, amber=non-blocking warn), icons always labelled, the calm rules (no gradients/blur/bounce, pills only for status/avatars, empty state = one sentence + one CTA).
- Append-only financials: no UPDATE/DELETE on `invoices` / `cash_movements`; corrections are reversing entries.
- Secrets (license, Drive refresh token, signed `first_run_at`) via `safeStorage`; PIN = scrypt, verified in Main.

---

## 10. Verification gates (every vertical + every wave gate)

- **Vitest 100% on the accounting core** — weighted-average (incl. qty≤0), close equation, returns w/ snapshot + `return_refund`, gapless counters (sale/return/purchase), unit conversion, discount distribution + rounding, quick-sale cost=0, locked-day guard, shrinkage value-snapshot stability, return-sign CHECK, signed reversing correction, the negative-stock "provisional-cost" flag (ACC #7), and the 6am business-day boundary incl. an `Africa/Cairo` DST-transition case.
- **Router tests** on an in-memory DB: each mutation's success + failure + transaction atomicity (failure mid-way ⇒ zero effect, no reserved number).
- **Invariant suite ث-1…ث-4** (CI, build-failing): drawer = Σ signed movements · each party balance = Σ its statement · each unit qty = Σ purchases − sales + returns ± adjustments. Plus a **light on-device invariant check at each day-close**, result written to `manifest.json` / `app_meta`.
- `tsc --noEmit` + adherence lint + **Playwright golden path** (first-run → cash sale → credit sale → return → expense → day-close → restore) + NSIS build on tag.
- **Perf budgets (TECH §16)** verified by **Performance Benchmarker** before beta: cold start ≤4s (HDD), search ≤50ms @5k units, save sale ≤300ms, close ≤2s, 200MB snapshot ≤15s, RAM ≤450MB.

---

## 11. Open-question resolutions (adopted defaults — vetoable)

Where the canonical docs resolved a point (✅) the resolution stands. For the still-open 🟡/🟢 points (ACCOUNTING §14, TECH §19) the plan adopts these documented recommendations:

| Item | Adopted default |
| --- | --- |
| Expense categories (ACC #11) | Fixed enum of 5: إيجار / كهربا / أجور / نقل / أخرى ("أخرى" the catch-all default) |
| Debt-aging + partial collection (ACC #12) | View joining credit invoices ↔ payments; partial collection allocates **FIFO to oldest** |
| Negative-stock valuation display (ACC #8) | Show as-is with a warning; do not zero it |
| Negative-stock profit distortion (ACC #7) | Accept the documented tradeoff (reality-first; ق-9/ق-6 forbid retroactive cost fixes) **and flag** sale lines whose cost snapshot was taken against ≤0 stock so the P&L marks them "provisional cost"; covered by a Vitest case |
| Business-day timezone (ACC §332, open) | Fixed IANA `Africa/Cairo` for the 6am boundary + all `business_date` derivation; DST via the zone database; independent of the Windows local TZ |
| Purchase-invoice correction (ACC #10) | Reversing entries on **sales only** in v1; purchase errors corrected via manual stock adjustment |
| Snapshot encryption (ACC #14) | **Off in v1** (recoverability priority, ت-13) + in-shop dedicated USB; **first post-v1 review item** ⚠️ |
| On-device invariant check (ACC #15) | Yes — light check at each close → manifest |
| Shrinkage vs damage detail (ACC #17) | v1 merges in the report (reason stored); detail later |
| Derived revenue/COGS (ACC #18) | Explicit: no stored revenue/COGS ledger; all derived via SQL |
| FTS5 (TECH #3) | Deferred; LIKE on normalized column; revisit if >50ms in beta |
| Code signing (TECH #6) | Distributor-install + SmartScreen note for v1; OV cert when volume justifies ⚠️ |
| Sentry (TECH #4) | Ships off; opt-in later |
| Keygen hosting (TECH #1) | Separate small droplet (isolation) |
| Printer matrix (TECH #5) | Built during beta; Xprinter 80mm first |

⚠️ = carries a user-facing risk the owner should accept knowingly.

---

## 12. Closeout

- **`design/` teardown:** durable pieces (fonts, logos, icons, token CSS, adherence lint) migrate in Wave 0; each prototype screen + specimen card is deleted once its real screen is built & verified (commit the migration first, so it stays recoverable). **`design-reference/` is kept** as the frozen visual record.
- **Docs relocation (final step, after the app is complete):** move `yomeya-product-plan.md`, `TECH.md`, `DESIGN.md`, `ACCOUNTING.md` into `docs/`. The code references none of them (§3).
- **Exit criteria:** each phase = its definition-of-done + all green gates; **overall** = the beta gate — 3 shops (the abaya store + two simple-catalog shops) hit the North-Star (close 6 of 7 days) for two consecutive weeks, with **zero data-loss** incidents.

## 13. Skills & subagents reference

**Skills:** `test-driven-development`, `clean-code-guard`, `test-guard`, `requesting-code-review`, `verification-before-completion`, `dispatching-parallel-agents`, `using-git-worktrees`, `subagent-driven-development`, `executing-plans`, `impeccable` / `frontend-design`, plus the in-repo `design/SKILL.md` adherence gate.

**Subagents:** Backend Architect, Database Optimizer, Frontend Developer, Security Engineer, UI Designer / UX Architect (undrawn screens), Code Reviewer, Performance Benchmarker, API Tester, Accessibility Auditor (WCAG AA + keyboard-first), DevOps Automator (NSIS / S3 / CloudFront / Keygen droplet).

---

## 14. Ops prerequisites lane (external — owner/distributor-owned, not code agents)

Infrastructure, credential, hardware, and policy tasks that **gate specific verticals but are not code**. They run in parallel with the build; a dependent vertical is not "done" until its prerequisite clears the acceptance check. The **DevOps Automator** can prepare scripts/runbooks, but credentials, hardware, and policy calls are human-owned (Ammar or the distributor).

| Prerequisite | Blocks | Acceptance check |
| --- | --- | --- |
| Keygen CE droplet + "Yomeya" product/policy + Ed25519 keypair (verify key embedded at build) | V4.2 activation end-to-end | A test license activates fully offline on a clean machine; transfer (deactivate → reissue) works |
| S3 / CloudFront updater hosting + `latest.yml` served `no-cache` | V4.3 real auto-update | A staged newer build auto-updates a prior install; the pre-install snapshot fires |
| Google OAuth client credentials (loopback flow) | V1.4 Drive backup | One-time consent → a snapshot lands in the Drive "Yomeya Backups" folder; refresh token persists in `safeStorage` |
| Printer hardware matrix (Xprinter 80mm first) | V4.1 print verification | The test page prints correct Arabic + a scannable barcode on ≥1 real model |
| Code-signing / SmartScreen policy (OV cert vs documented distributor-install) | the signed installer | The installer runs without a SmartScreen block, or the distributor-install path is documented & accepted |
| Drive restore testing on a real account | restore-drill sign-off | The monthly drill opens a real Drive snapshot read-only and shows its manifest |

---

*Note: do not commit this spec or the resulting implementation plan (per owner instruction). The canonical decision references above are for builder orientation only and must not leak into shipped code (§3).*
