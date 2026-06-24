# CLAUDE.md — Yomeya («يومية»)

Offline-first Windows desktop POS + simplified accounting for small Egyptian retail shops. Arabic-first (Egyptian dialect), RTL. v1 scope: **single branch, single user (the shop owner), no VAT on invoices.** The pitch: *دفتر صاحب المحل — بس بيحسب لوحده، وعمره ما بيضيع* ("the shopkeeper's ledger that does the math itself and never gets lost").

## Project state (read this first)

**Plan 00 (the kernel) is built** — on branch `yomeya-kernel` (not yet merged to `main`). The scaffold (electron-vite + React/TS), the full 16-table SQLite schema, the tRPC/i18n/design-system contracts, the 16 ported components, and the app shell all exist, and the Wave-0 exit gate passes (`tsc` ×2, 48 vitest tests, oxlint, `npm run build`). **Plan 1 (foundation) is also built** on `yomeya-kernel` — POS cash sale + return, inventory (simple + model variants), drawer + day-close, the three-destination backup engine, and trial/clock-guard read-only mode — all 21 tasks built TDD-first with a per-task review and one final whole-branch review; the phase exit gate passes (`tsc` ×2, **135 vitest tests**, oxlint, `npm run build`) and the built Electron 42 app boots (DB open/migrate/seed verified at runtime). The cash sign convention is single-sourced in `cash-core` (`OUTFLOW_TYPES`/`signedAmount`); the accounting-core invariant suite (`tests/invariants.test.ts`) holds. The frozen procedure matrix is published at [contracts/manifest.md](docs/superpowers/plans/contracts/manifest.md). **Plan 2 (books) is built** on branch `yomeya-books` (off `main`; not yet merged) — credit/mixed customer sales + partial collection (FIFO aging reconstruction), supplier book + purchases (weighted-average cost incl. bulk→base and the qty≤0 edge), quick categorized expenses, and the programmatic invariant suite (`src/main/lib/invariants.ts` — drawer/customer/supplier/unit-qty, consumed by Plan 3) — all 11 tasks built TDD-first with a per-task review and one final whole-branch review; the phase exit gate passes (`tsc` ×2, **186 vitest tests**, oxlint, `npm run build`) and a Playwright end-to-end (`e2e/plan2.mjs`, `npm run e2e:plan2`) drives the real money flows (credit sale → collect → statement; credit purchase → weighted-avg cost; supplier pay; expense; drawer sign convention) through the IPC bridge + SQLite in the built app. **Plan 3 (understanding) is built** on `yomeya-books` — six read-only reports (monthly P&L, day summary, top items by sales/margin, low-stock reorder, FIFO debt aging, cash statement) + per-period CSV export, surfaced through the seven-procedure `reports` router and the RTL reports screen (rail + six report views), every figure bucketed by the 6am-Cairo business day **in-process** (intentional for single-shop volumes; not an indexed `created_at` range) and cross-checked against the Plan 2 invariant suite — all 14 tasks + an integration gate built TDD-first via a Workflow-orchestrated run (per-task implement→adversarial-review→fix), with a final whole-branch review that caught and fixed a reversed-outflow sign bug (the report engine now shares `cash-core`'s `signedAmount` rather than re-deriving it); the phase exit gate passes (`tsc` ×2, **223 vitest tests**, oxlint, `npm run build`), and a Playwright run (`e2e/plan3.mjs`, `npm run e2e:plan3`) drives the six report queries through the IPC bridge + SQLite **and** clicks through every sidebar route in the built app. The shell router is an exhaustive `Record<NavKey, …>` table so every nav route maps to a screen at compile time — a regression fix, since the sale/inventory/customers/suppliers/expenses screens were built and unit-tested but had never been wired into the shell (so they rendered a "coming soon" placeholder in the running app). **Plan 4 builds against that frozen manifest.** Toolchain note: the **test suite runs on Node 22** (ABI 127) and the **app runs on Electron 42** (ABI 146); with no C++ build tools here, better-sqlite3's single native binary is switched between the two by downloading the matching prebuilt — `npm run rebuild:electron` vs `npm run rebuild:node` (driven by `scripts/rebuild-native.mjs`). The repo rests at Node-ABI (test gate green) and `predev` auto-flips to Electron, so `npm run dev` self-heals. See *Commands* for the two app-launch gotchas (`Electron uninstall`, `ELECTRON_RUN_AS_NODE`).

## Where truth lives (ranked authority)

On a cross-domain conflict, the higher source wins. Within their own domain, behaviour and visual/voice/API are each authoritative.

1. **[yomeya-product-plan.md](yomeya-product-plan.md)** — *behaviour authority*: what every flow must DO. Settled product decisions are coded ق-1…ق-23. ("Why.")
2. **[DESIGN.md](DESIGN.md)** — *visual / voice / API authority, BINDING*: design tokens, the Egyptian-Arabic voice, component APIs, the keyboard map. The `design/` prototype and `design-reference/` screenshots are a **disposable reference, not a spec** — the prototype fakes its behaviour (any-4-digit unlock, hardcoded catalog, no persistence, no double-entry), so for returns, quick-sale COGS, and drawer-correction flows you must derive behaviour from the product plan, not copy the prototype.
3. **[TECH.md](TECH.md)** — *architecture & data model*: tables, transactions, technical decisions ت-1…ت-16. Yields to the product plan on conflict.
4. **[ACCOUNTING.md](ACCOUNTING.md)** — *financial-correctness reference*: the reverse-translation/audit bridge (states the real double-entry the UI deliberately hides). Carries the numbered accounting decision register.
5. **The five plans** — the build script derived from all of the above; see *How to build it*.

Once code exists, the **code is the truth**; reconcile the docs to it and flag disagreements rather than silently following a stale spec.

## Non-negotiable invariants

These protect money and trust. Breaking one is a defect regardless of what a task says.

- **Money is `INTEGER` قرش everywhere** — DB columns, IPC payloads, and every money component prop (`MoneyAmount`, `StatCard`, `TotalPanel`, …). No float in any financial path (parsing, accumulation, storage). The only sanctioned float is the single `/100` inside display formatting.
- **Time is `INTEGER` unix-ms UTC.** The business-day boundary is **6am in the fixed IANA zone `Africa/Cairo`** (DST via the zone DB — never the machine TZ, never a hardcoded offset). Only the time helper derives `business_date`.
- **Every money operation is one atomic transaction**, and **financials are append-only**: never `UPDATE`/`DELETE` on `invoices` or `cash_movements` — corrections are reversing entries. Balances (customer / supplier / drawer / quantity) are cached columns written **inside the same transaction**; reports are SQL over the movements — no nightly recompute, no "save" button.
- **Process boundary:** the Renderer is **UI only** — it never touches Node or the database. All logic, DB, and I/O live in Main. Preload exposes **only** the tRPC bridge. Every IPC input is zod-validated and returns the unified error envelope.
- **All UI text comes from typed i18n keys** (`i18n/ar.ts`); **zero Arabic string literals in components**; code identifiers are English.
- **Design:** semantic tokens only (no raw hex/px). Three colour meanings — **green = in, red = out/overdue/destructive, amber = non-blocking warning**. Icons are always paired with an Arabic label. No gradients/blur/bounce. Minimum window **1366×768**.
- **Security (non-negotiable):** `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`; strict CSP `default-src 'self'` (no CDN — all fonts/icons/assets bundled; the **dev server alone** relaxes `script-src`/`connect-src` via a `serve`-only Vite transform in `electron.vite.config.ts` so React Fast-Refresh's inline preamble runs — without it `npm run dev` is a blank window; the shipped `index.html` stays strict); `will-navigate` denied and `setWindowOpenHandler` returns `{ action: 'deny' }`; single window. The app is fully offline; the only deliberate network I/O is Main-side (Google Drive backup, license, update) — never from the renderer.
- **`branch_id`** sits on the aggregate-root tables from day one (one seeded branch, hidden from the UI) — multi-branch readiness without the UI.
- **Doc-silence:** shipped code and commit messages reference **no** spec document and **no** decision code (ق / ت / ث / §). Comments are lean — only the non-obvious earns one. (This rule governs shipped code, not this file.)

## Architecture

Three-process **Electron 42.x** app (Chromium 148 / Node 24): **Renderer** = UI, **Main** = all logic/DB/services, **Preload** = tRPC bridge only. SQLite (better-sqlite3 + Drizzle) is the single source of truth — one DB file = one complete backup.

**tRPC transport (build decision):** the renderer uses electron-trpc's `ipcLink` and the preload uses its `exposeElectronTRPC`, but the **main-side IPC handler is a small in-house tRPC-v11 shim** (`src/main/trpc/ipc.ts`) — electron-trpc 0.7.1's own `createIPCHandler` targets tRPC **v10** (a `router.getErrorShape` method, `callProcedure` with `rawInput`) and throws on this project's tRPC v11. The shim dispatches each request through the router's `createCaller` + `getErrorShape`, preserving the frozen `data.app` error envelope and superjson transform. Because `sandbox: true` forbids a preload from `require`-ing node_modules, **electron-trpc is bundled into the preload** (`externalizeDepsPlugin({ exclude: ['electron-trpc'] })`), not externalized. Both failures present identically as a blank window; the boot+IPC path is guarded by a Playwright runtime smoke (`e2e/smoke.mjs`, `npm run e2e`).

Stack: electron-vite · React + TypeScript · Tailwind (RTL) + shadcn/ui · Zustand + TanStack Query · electron-trpc + zod + superjson · better-sqlite3 + Drizzle ORM + drizzle-kit · Vitest + Testing Library + jsdom. Packaging: electron-builder (NSIS) + electron-updater.

**Renderer styling (build decision):** Tailwind **v4**, CSS-first — config lives in `src/renderer/styles/index.css` (`@import "tailwindcss"` + `@source` + `@theme`); there is **no `tailwind.config.ts`**. Design-system adherence is enforced by **TypeScript prop types** (the component contracts) + oxlint's import-via-barrel rule + code review — oxlint cannot run the ESLint `no-restricted-syntax` token/prop guards, so component prop enums must be expressed as strict TS types.

## How to build it

**Execution method (required).** The plans are written for `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` — one task at a time, **TDD** (write the test, watch it fail for the right reason, make it pass), with a **commit per task**.

**Order.** Plan 00 (kernel) runs **first and sequentially** — it stands up the scaffold and freezes the cross-plan interfaces. Plans 1–4 then build **against those frozen interfaces** and are parallelizable:

| Plan | File | Scope |
| --- | --- | --- |
| 00 — kernel | [00-kernel](docs/superpowers/plans/2026-06-21-yomeya-00-kernel.md) | scaffold, full schema (16 tables), tRPC/i18n/design contracts, app shell |
| 1 — foundation | [01-foundation](docs/superpowers/plans/2026-06-21-yomeya-01-foundation.md) | cash sale + return, inventory, drawer + day-close, 3-destination backup, trial/read-only mode |
| 2 — books | [02-books](docs/superpowers/plans/2026-06-21-yomeya-02-books.md) | customer book (credit/mixed + collection), supplier book + purchases (weighted-avg cost), expenses |
| 3 — understanding | [03-understanding](docs/superpowers/plans/2026-06-21-yomeya-03-understanding.md) | six read-only reports + CSV export, cross-checked against the Plan 2 invariant suite |
| 4 — polish | [04-polish](docs/superpowers/plans/2026-06-21-yomeya-04-polish.md) | thermal receipt printing, offline Ed25519 license, auto-update with rollback-safe migration, onboarding |

**Commands** (the scaffold is in place; these run today):

- Tests: `npx vitest run <path>` — e.g. `npx vitest run tests/main/lib/money.test.ts` (full suite: `npx vitest run`). If you've just run the app, first `npm run rebuild:node` — the native better-sqlite3 binary stays Electron-ABI until flipped back, else every DB test fails with a `NODE_MODULE_VERSION` mismatch.
- Typecheck: `npx tsc -p tsconfig.node.json --noEmit && npx tsc -p tsconfig.web.json --noEmit` (the bare `tsc --noEmit` on the root is a no-op — solution-style config with project references)
- Lint: `npx oxlint --config .oxlintrc.json src/renderer`
- Migrations: `npx drizzle-kit generate`
- Build: `npm run build`
- Runtime smoke (Playwright): `npm run e2e` — launches the **built** app and asserts the renderer mounts and a real tRPC round-trip returns data (catches the blank-window class of bug unit tests can't). Needs a prior `npm run build` and the **Electron-ABI** binary (`npm run rebuild:electron`); ensure `ELECTRON_RUN_AS_NODE` is unset.
- Run the app (dev): `npm run dev` — `predev` downloads better-sqlite3's Electron-ABI prebuilt first. The app also needs Electron's own binary in `node_modules/electron/dist`; if a fresh/scripts-skipped install left it absent (symptom: `Electron uninstall`), run `node node_modules/electron/install.js`. When launching from a VS Code-integrated/extension terminal, ensure `ELECTRON_RUN_AS_NODE` is **not** set — otherwise Electron runs as plain Node, `app` is `undefined`, and Main throws `Cannot read properties of undefined (reading 'whenReady')`.

The full frozen procedure matrix (every signature the plans implement/consume) is produced at the **end of Plan 00** as [docs/superpowers/plans/contracts/manifest.md](docs/superpowers/plans/contracts/manifest.md) — now produced (Plan 00 complete). Sub-routers import their tRPC primitives from `src/main/trpc/trpc.ts` (the primitives base, no router imports); `src/main/trpc/router.ts` is the aggregation barrel that registers every router and re-exports the primitives.

**External, non-blocking prerequisite:** real Google Drive backup and its restore-drill need Google OAuth credentials. Phase 1 builds against the interface and stubs the network, so this never blocks code.

## Conventions

- **Docs follow every change — keep them in sync.** Before a task is done (and before each commit), check whether the change ripples into any doc surface and update it in the *same* change: the relevant plan, the spec set ([yomeya-product-plan.md](yomeya-product-plan.md) / [TECH.md](TECH.md) / [ACCOUNTING.md](ACCOUNTING.md) / [DESIGN.md](DESIGN.md)), and **this `CLAUDE.md`** — e.g. when the scaffold lands and the `npx …` commands become real npm scripts, when `contracts/manifest.md` is produced, or when a phase completes. Grep the docs for any renamed symbol before finishing. If code and a reviewed spec diverge, update the doc **or** flag the conflict — never let them drift silently.
- **Per-task code commits** during execution. Commit messages obey doc-silence (no spec/decision references).
- **The plan documents under `docs/superpowers/plans/` are not committed to git** (owner instruction, stated in the kernel plan). Commit the code they produce, not the plans.
