# Yomeya Kernel (Wave 0) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the Electron scaffold, the full database schema, the type-safe IPC + i18n + design-system contracts, and the app shell — so feature verticals in Plans 1–4 can be built in parallel against frozen interfaces.

**Architecture:** Three-process Electron app (Renderer = UI only, Main = all logic/DB/services, Preload = a tRPC bridge only). SQLite via better-sqlite3 + Drizzle is the single source of truth; money is integer قرش; every IPC call is zod-validated and returns a unified error envelope. The renderer is built on migrated design tokens + shadcn primitives, RTL.

**Tech Stack:** Electron 42.x, electron-vite, TypeScript, React, Tailwind (RTL), shadcn/ui, Zustand, TanStack Query, electron-trpc, zod, superjson, better-sqlite3, Drizzle ORM + drizzle-kit, Vitest, Testing Library + jsdom.

## Global Constraints

- Electron **42.x latest patch** (Chromium 148 / Node 24); lockfile committed.
- Security flags, non-negotiable: `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`; strict CSP `default-src 'self'` (no CDN — all fonts/icons/assets bundled); zod on every IPC input; `will-navigate` denied + `setWindowOpenHandler` returns `{ action: 'deny' }`. Single window.
- Money = **INTEGER قرش** everywhere — DB, IPC, **and every money component prop** (`MoneyAmount`, `StatCard`, `TotalPanel`, …). This is a deliberate change from the design prototype, which passed pounds; in the real app components receive قرش and convert via `formatMoney`. **No float in any financial path** (parsing, accumulation, storage); the only sanctioned float is the single `/100` inside display formatting.
- Time = **INTEGER unix-ms UTC**; only `lib/time.ts` formats and derives `business_date`; the **6am business-day boundary is computed in the fixed IANA zone `Africa/Cairo`** (DST via the zone DB — not the machine TZ, not a hardcoded offset).
- All UI text comes from **typed `i18n` keys** (`i18n/ar.ts`); **zero Arabic string literals in components**; code identifiers are English.
- Design: **semantic tokens only** (no raw hex/px), the three colour meanings (green=in, red=out/overdue/destructive, amber=non-blocking warn), **icons always paired with an Arabic label**, no gradients/blur/bounce, pills only for status/avatars. Min window **1366×768**.
- **Doc-silence:** shipped code and commit messages reference no design/tech/product doc and no decision code (`ق`/`ت`/`§`/`ث`). Comments are lean — only the non-obvious earns one.
- **Append-only financials:** no UPDATE/DELETE on `invoices`/`cash_movements`; corrections are reversing entries.
- `branch_id` is a direct column only on the aggregate roots `counters, items, invoices, purchases, cash_movements, day_closes, stock_adjustments`; child rows inherit via parent FK; `settings/app_meta/backup_queue` and `customers/suppliers` carry none.
- This plan document is **not** committed to git (owner instruction). Per-task code commits below are expected during execution.

## File Structure

| Path | Responsibility |
| --- | --- |
| `package.json`, `electron.vite.config.ts`, `vitest.config.ts`, `electron-builder.yml`, `tsconfig*.json` | Scaffold, build, test, type config |
| `src/main/window.ts` | **Pure** window/security config (testable, no side effects) |
| `src/main/index.ts` | Side-effectful app entrypoint (`app.whenReady`, attaches tRPC) |
| `src/main/db/schema.ts` | Drizzle schema — all 16 tables; the data contract |
| `src/main/db/client.ts` | Open DB, pragmas, migrations, `ANALYZE`, schema version |
| `src/main/db/seed.ts` | Default branch, settings, counters, schema version |
| `src/main/lib/{money,time,arabic-normalize,keymap}.ts` | Pure helpers |
| `src/main/auth/tokens.ts` | Main-process unlock-token store (issue/validate/expire) |
| `src/main/lib/pin.ts` | scrypt PIN hash/verify + lockout |
| `src/main/trpc/{errors,context,router}.ts` | Error envelope (code mapping), context, root barrel, `protectedProcedure` |
| `src/main/routers/settings.ts` | First real router (shop + PIN); proves the contract |
| `src/preload/index.ts` | `contextBridge` exposing only the tRPC link |
| `src/renderer/styles/tokens/*.css`, `tailwind.config.ts`, `.oxlintrc.json` | Migrated tokens, RTL Tailwind, adherence lint |
| `src/renderer/components/**` + `index.ts` | The 16 design primitives ported onto tokens/shadcn |
| `src/renderer/app/{Shell,Sidebar,TopBar,LockScreen}.tsx`, `nav.ts`, `settings/registry.ts` | App frame + registries |
| `src/renderer/i18n/{ar.ts,index.ts}`, `src/renderer/stores/root.ts` | i18n + Zustand root |
| `tests/setup.renderer.ts` | Testing Library/jest-dom setup |
| `docs/superpowers/plans/contracts/manifest.md` | The **full** frozen procedure matrix (Wave 0 exit) |

---

### Task 1: Scaffold + pure security module + test harness

**Files:**
- Create: `package.json`, `electron.vite.config.ts`, `vitest.config.ts`, `tsconfig.json`, `tsconfig.node.json`, `electron-builder.yml`, `tests/setup.renderer.ts`
- Create: `src/main/window.ts`, `src/main/index.ts`, `src/preload/index.ts`, `src/renderer/index.html`, `src/renderer/main.tsx`
- Test: `tests/main/window.test.ts`

**Interfaces:**
- Produces: `WEB_PREFERENCES` and `navigationDenied(url): boolean` and `applyWindowGuards(win)` (pure, in `window.ts`); `createWindow(): BrowserWindow` (in `index.ts`, side-effectful).

- [ ] **Step 1: Initialize scaffold + install deps**

Run: `npm create @quick-start/electron@latest yomeya -- --template react-ts`, merge into the repo root (keep `design/`, `docs/`, `design-reference/`). Then:

Run: `npm i better-sqlite3 drizzle-orm zod superjson @trpc/server @trpc/client electron-trpc @tanstack/react-query zustand lucide-react @radix-ui/react-dialog clsx tailwind-merge`

Run: `npm i -D drizzle-kit vitest @vitest/coverage-v8 jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event playwright @playwright/test oxlint tailwindcss`

- [ ] **Step 2: Configure Vitest for both environments**

```ts
// vitest.config.ts
import { defineConfig } from 'vitest/config'
export default defineConfig({
  test: {
    environment: 'node', // main tests; renderer tests opt into jsdom via a per-file docblock
    setupFiles: ['tests/setup.renderer.ts'],
    coverage: { provider: 'v8' },
  },
})
```

```ts
// tests/setup.renderer.ts
import '@testing-library/jest-dom/vitest'
```

(Renderer test files start with `// @vitest-environment jsdom`.)

- [ ] **Step 3: Write the failing security test**

```ts
// tests/main/window.test.ts
import { describe, it, expect } from 'vitest'
import { WEB_PREFERENCES, navigationDenied } from '../../src/main/window'

describe('window security', () => {
  it('locks the renderer down', () => {
    expect(WEB_PREFERENCES.contextIsolation).toBe(true)
    expect(WEB_PREFERENCES.sandbox).toBe(true)
    expect(WEB_PREFERENCES.nodeIntegration).toBe(false)
  })
  it('denies external navigation', () => {
    expect(navigationDenied('https://evil.example')).toBe(true)
  })
})
```

- [ ] **Step 4: Run it — expect FAIL** (`window.ts` missing). Run: `npx vitest run tests/main/window.test.ts`

- [ ] **Step 5: Implement the pure module + the side-effectful entry (split)**

```ts
// src/main/window.ts  — pure, no electron side effects at import
import type { BrowserWindow } from 'electron'
import { join } from 'path'

export const WEB_PREFERENCES = {
  preload: join(__dirname, '../preload/index.js'),
  contextIsolation: true,
  sandbox: true,
  nodeIntegration: false,
} as const

export function navigationDenied(_url: string): boolean { return true }

export function applyWindowGuards(win: BrowserWindow): void {
  win.webContents.on('will-navigate', (e) => e.preventDefault())
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
}

export const WINDOW_OPTS = { width: 1366, height: 768, minWidth: 1366, minHeight: 768, show: false, autoHideMenuBar: true } as const
```

```ts
// src/main/index.ts  — side-effectful entrypoint
import { app, BrowserWindow } from 'electron'
import { join } from 'path'
import { WEB_PREFERENCES, WINDOW_OPTS, applyWindowGuards } from './window'

export function createWindow(): BrowserWindow {
  const win = new BrowserWindow({ ...WINDOW_OPTS, webPreferences: WEB_PREFERENCES })
  applyWindowGuards(win)
  win.once('ready-to-show', () => win.show())
  if (process.env.ELECTRON_RENDERER_URL) win.loadURL(process.env.ELECTRON_RENDERER_URL)
  else win.loadFile(join(__dirname, '../renderer/index.html'))
  return win
}

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
})
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
```

Add the CSP meta to `index.html`: `default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'`, and `<html dir="rtl" lang="ar">`.

- [ ] **Step 6: Run it — expect PASS.** Run: `npx vitest run tests/main/window.test.ts`

- [ ] **Step 7: Commit**: `git add -A && git commit -m "chore: scaffold electron app with pure security module and test harness"`

---

### Task 2: Migrate design tokens + RTL Tailwind + adherence lint

**Files:**
- Create: `src/renderer/styles/tokens/*.css` (6), `src/renderer/styles/index.css`, fonts/logo/icons under `src/renderer/assets/**`, `tailwind.config.ts`, `.oxlintrc.json`, `src/renderer/lib/cn.ts`
- Test: `tests/renderer/tokens.test.ts`

**Interfaces:**
- Produces: CSS custom properties app-wide (`--money-in`, `--surface-card`, `--brand`, `--control-md`, …); Tailwind `dir: rtl` with logical properties; `.yomeya-num` utility.

- [ ] **Step 1: Copy durable assets** from `design/tokens/*.css`, `design/assets/fonts/`, `design/assets/logo/`, `design/assets/icons/` into the paths above; `styles/index.css` `@import`s the six token files in order (fonts, colors, typography, spacing, elevation, base); repoint `@font-face` urls.

- [ ] **Step 2: Write the failing token test**

```ts
// tests/renderer/tokens.test.ts
import { readFileSync } from 'fs'
import { it, expect } from 'vitest'
const css = readFileSync('src/renderer/styles/tokens/colors.css', 'utf8')
it('defines the semantic money + brand aliases', () => {
  for (const t of ['--money-in', '--money-out', '--warn', '--brand', '--bg-app', '--surface-card'])
    expect(css).toContain(t)
})
```

- [ ] **Step 3: Run it — expect PASS** if assets copied (FAIL = a token file missing). Run: `npx vitest run tests/renderer/tokens.test.ts`

- [ ] **Step 4: Configure RTL Tailwind + adherence lint + `cn`.** `tailwind.config.ts` content globs `./src/renderer/**/*.{ts,tsx,html}`; link `styles/index.css`. Copy `design/_adherence.oxlintrc.json` → `.oxlintrc.json`, repointing the import-restriction target from the missing `index.js` to `src/renderer/components/index.ts`. Create `src/renderer/lib/cn.ts` exporting `cn(...inputs) = twMerge(clsx(inputs))` (used by the ported components and the Radix-based modals).

- [ ] **Step 5: Verify lint runs.** Run: `npx oxlint --config .oxlintrc.json src/renderer || true`

- [ ] **Step 6: Commit**: `git add -A && git commit -m "feat: migrate design tokens, fonts, icons, RTL tailwind, adherence lint"`

---

### Task 3: Full Drizzle schema (16 tables, parents-first) — the data contract

**Files:**
- Create: `src/main/db/schema.ts`
- Test: `tests/main/db/schema.test.ts`

**Interfaces:**
- Produces: Drizzle table objects + inferred types for all 16 tables, consumed by every router in Plans 1–4: `branches, settings, counters, items, variants, customers, suppliers, invoices, invoiceLines, purchases, purchaseLines, cashMovements, dayCloses, appMeta, stockAdjustments, backupQueue`. Money columns integer قرش; timestamps integer ms.

- [ ] **Step 1: Write the failing constraint tests**

```ts
// tests/main/db/schema.test.ts  (raw SQL so it runs before client.ts exists)
import Database from 'better-sqlite3'
import { describe, it, expect, beforeEach } from 'vitest'
import { readFileSync, readdirSync } from 'fs'

function freshDb() {
  const db = new Database(':memory:')
  for (const f of readdirSync('drizzle').filter((f) => f.endsWith('.sql')).sort())
    db.exec(readFileSync(`drizzle/${f}`, 'utf8'))
  return db
}
let db: Database.Database
beforeEach(() => { db = freshDb(); db.exec(`INSERT INTO branches (id,name,is_default) VALUES (1,'المحل',1)`) })

it('rejects an invoice where paid_cash + on_credit != total', () => {
  expect(() => db.prepare(`INSERT INTO invoices (branch_id,no,kind,subtotal,total,paid_cash,on_credit,created_at) VALUES (1,1,'sale',1000,1000,300,300,0)`).run()).toThrow()
})
it('rejects a sale invoice with a negative total', () => {
  expect(() => db.prepare(`INSERT INTO invoices (branch_id,no,kind,subtotal,total,paid_cash,on_credit,created_at) VALUES (1,2,'sale',-100,-100,-100,0,0)`).run()).toThrow()
})
it('requires a note on a reversing cash movement', () => {
  expect(() => db.prepare(`INSERT INTO cash_movements (branch_id,type,amount,reverses_movement_id,created_at) VALUES (1,'expense',-500,1,0)`).run()).toThrow()
})
it('lets sale #1 and return #1 coexist (per-kind counters)', () => {
  db.prepare(`INSERT INTO invoices (branch_id,no,kind,subtotal,total,paid_cash,on_credit,created_at) VALUES (1,1,'sale',1000,1000,1000,0,0)`).run()
  expect(() => db.prepare(`INSERT INTO invoices (branch_id,no,kind,subtotal,total,paid_cash,on_credit,created_at) VALUES (1,1,'return',-1000,-1000,-1000,0,0)`).run()).not.toThrow()
})
it('rejects a return invoice with positive paid_cash', () => {
  expect(() => db.prepare(`INSERT INTO invoices (branch_id,no,kind,subtotal,total,paid_cash,on_credit,created_at) VALUES (1,2,'return',-1000,-1000,1000,0,0)`).run()).toThrow()
})
it('rejects a purchase line with neither item nor variant', () => {
  db.prepare(`INSERT INTO suppliers (id,name,balance) VALUES (1,'مورد',0)`).run()
  db.prepare(`INSERT INTO purchases (id,branch_id,no,supplier_id,total,paid_cash,on_credit,created_at) VALUES (1,1,1,1,1000,1000,0,0)`).run()
  expect(() => db.prepare(`INSERT INTO purchase_lines (purchase_id,qty,unit_cost,total) VALUES (1,1,1000,1000)`).run()).toThrow()
})
it('allows a negative close_adjustment with no reversal ref (shortage close)', () => {
  expect(() => db.prepare(`INSERT INTO cash_movements (branch_id,type,amount,created_at) VALUES (1,'close_adjustment',-500,0)`).run()).not.toThrow()
})
it('rejects closing the same business day twice', () => {
  db.prepare(`INSERT INTO day_closes (branch_id,business_date,opening,expected,counted,diff,created_at) VALUES (1,'2026-06-21',0,0,0,0,0)`).run()
  expect(() => db.prepare(`INSERT INTO day_closes (branch_id,business_date,opening,expected,counted,diff,created_at) VALUES (1,'2026-06-21',0,0,0,0,0)`).run()).toThrow()
})
```

- [ ] **Step 2: Run it — expect FAIL** (no migration). Run: `npx vitest run tests/main/db/schema.test.ts`

- [ ] **Step 3: Implement the schema, declaring parents before children.** Order: `branches → settings → appMeta → counters → customers → suppliers → items → variants → invoices → invoiceLines → purchases → purchaseLines → cashMovements → dayCloses → stockAdjustments → backupQueue`. Representative tables (replicate the pattern for the rest, columns exactly per the data model):

```ts
// src/main/db/schema.ts
import { sqliteTable, integer, text, unique, check } from 'drizzle-orm/sqlite-core'
import { sql } from 'drizzle-orm'

export const branches = sqliteTable('branches', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  isDefault: integer('is_default').notNull().default(0),
})

export const customers = sqliteTable('customers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  phone: text('phone'),
  creditLimit: integer('credit_limit'),
  balance: integer('balance').notNull().default(0),
  notes: text('notes'),
})

export const items = sqliteTable('items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  branchId: integer('branch_id').notNull().references(() => branches.id),
  name: text('name').notNull(),
  searchName: text('search_name').notNull(),
  type: text('type', { enum: ['simple', 'model'] }).notNull().default('simple'),
  unit: text('unit').notNull(),
  bulkUnit: text('bulk_unit'),
  bulkFactor: integer('bulk_factor'),
  barcode: text('barcode'),
  price: integer('price').notNull().default(0),
  costAvg: integer('cost_avg').notNull().default(0),
  qty: integer('qty').notNull().default(0),
  reorderLevel: integer('reorder_level').notNull().default(0),
  isActive: integer('is_active').notNull().default(1),
})

export const invoices = sqliteTable('invoices', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  branchId: integer('branch_id').notNull().references(() => branches.id),
  no: integer('no').notNull(),
  kind: text('kind', { enum: ['sale', 'return'] }).notNull(),
  refInvoiceId: integer('ref_invoice_id'),
  customerId: integer('customer_id').references(() => customers.id),
  subtotal: integer('subtotal').notNull(),
  discountKind: text('discount_kind', { enum: ['amount', 'percent'] }),
  discountValue: integer('discount_value'),
  total: integer('total').notNull(),
  paidCash: integer('paid_cash').notNull().default(0),
  onCredit: integer('on_credit').notNull().default(0),
  createdAt: integer('created_at').notNull(),
}, (t) => ({
  uniqNo: unique().on(t.branchId, t.kind, t.no), // per-kind gapless counters: sale#1 and return#1 must coexist
  balanced: check('inv_balanced', sql`${t.paidCash} + ${t.onCredit} = ${t.total}`),
  sign: check('inv_sign', sql`(${t.kind} = 'sale' AND ${t.subtotal} >= 0 AND ${t.total} >= 0 AND ${t.paidCash} >= 0 AND ${t.onCredit} >= 0 AND (${t.discountValue} IS NULL OR ${t.discountValue} >= 0)) OR (${t.kind} = 'return' AND ${t.subtotal} <= 0 AND ${t.total} <= 0 AND ${t.paidCash} <= 0 AND ${t.onCredit} <= 0 AND (${t.discountValue} IS NULL OR ${t.discountValue} <= 0))`),
}))

export const cashMovements = sqliteTable('cash_movements', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  branchId: integer('branch_id').notNull().references(() => branches.id),
  type: text('type', { enum: ['sale_cash','customer_payment','opening_deposit','purchase_cash','supplier_payment','expense','owner_draw','return_refund','close_adjustment'] }).notNull(),
  amount: integer('amount').notNull(),
  refKind: text('ref_kind'),
  refId: integer('ref_id'),
  reversesMovementId: integer('reverses_movement_id'),
  expenseCategory: text('expense_category', { enum: ['rent','electricity','wages','transport','other'] }),
  note: text('note'),
  dayCloseId: integer('day_close_id'),
  createdAt: integer('created_at').notNull(),
}, (t) => ({
  signed: check('mv_signed', sql`${t.amount} <> 0 AND (${t.amount} > 0 OR ${t.reversesMovementId} IS NOT NULL OR ${t.type} = 'close_adjustment')`),
  reversalNote: check('mv_reversal_note', sql`${t.reversesMovementId} IS NULL OR ${t.note} IS NOT NULL`),
}))
```

Add the remaining tables with exact columns: `settings(key PRIMARY KEY, value)`, `appMeta(key PRIMARY KEY, value)`, `counters(branchId, kind enum, value; UNIQUE(branchId,kind))`, `suppliers(... phone?, balance, notes)`, `variants(id, itemId→items, size?, color?, barcode?, priceOverride?, costAvg, qty, reorderLevel?)`, `invoiceLines(id, invoiceId→invoices, itemId?, variantId?, description?, qty, unitPrice, unitCost, total, provisionalCost (integer 0/1 NOT NULL default 0 — set by saveSale when the line's cost snapshot is taken at stock ≤ 0); CHECK exactly one of item_id/variant_id/description is non-null)`, `purchases(id, branchId, no, supplierId?, total, paidCash, onCredit, createdAt; UNIQUE(branch_id, no))`, `purchaseLines(id, purchaseId→purchases, itemId?, variantId?, qty, unitCost, total; CHECK exactly one of item_id/variant_id is non-null)`, `dayCloses(id, branchId, businessDate, opening, expected, counted, diff, note?, createdAt; UNIQUE(branch_id, business_date))`, `stockAdjustments(id, branchId, itemId?, variantId?, qtyDelta, unitCostSnapshot, valueDelta, reason enum['damage','count','other'], note?, createdAt; CHECK exactly one of item_id/variant_id is non-null)`, `backupQueue(id, snapshotPath, dest, status, attempts, createdAt)`. Indexes: `items.searchName`, `variants.itemId`, partial-unique `items.barcode`/`variants.barcode WHERE barcode IS NOT NULL`, `cashMovements.createdAt`, `cashMovements.dayCloseId`, `invoiceLines.invoiceId`.

- [ ] **Step 4: Generate the migration + run the test.** Run: `npx drizzle-kit generate && npx vitest run tests/main/db/schema.test.ts` — expect PASS.

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: full sqlite schema with balance, sign, and reversal-note checks"`

---

### Task 4: DB client — pragmas, migrations, ANALYZE, schema version

**Files:**
- Create: `src/main/db/client.ts`, `drizzle.config.ts`
- Test: `tests/main/db/client.test.ts`

**Interfaces:**
- Consumes: `schema` (Task 3), `appMeta` table.
- Produces: `openDb(path): BetterSQLite3Database<typeof schema>` (pragmas applied); `runMigrations(db): void` (migrates **then** runs `ANALYZE`); `getSchemaVersion(db): number` (reads `app_meta.schema_version`, default 0); `setSchemaVersion(db, n): void`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/db/client.test.ts
import { describe, it, expect } from 'vitest'
import { openDb, runMigrations, getSchemaVersion, setSchemaVersion } from '../../../src/main/db/client'

it('applies foreign_keys + tracks schema version', () => {
  const db = openDb(':memory:'); runMigrations(db)
  expect((db as any).$client.pragma('foreign_keys', { simple: true })).toBe(1)
  setSchemaVersion(db, 1)
  expect(getSchemaVersion(db)).toBe(1)
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/db/client.test.ts`

- [ ] **Step 3: Implement**

```ts
// src/main/db/client.ts
import Database from 'better-sqlite3'
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { eq } from 'drizzle-orm'
import * as schema from './schema'
import { appMeta } from './schema'

export function openDb(path: string): BetterSQLite3Database<typeof schema> {
  const sqlite = new Database(path)
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('synchronous = NORMAL')
  sqlite.pragma('foreign_keys = ON')
  sqlite.pragma('busy_timeout = 5000')
  return drizzle(sqlite, { schema })
}

export function runMigrations(db: BetterSQLite3Database<typeof schema>): void {
  migrate(db, { migrationsFolder: 'drizzle' })
  ;(db as any).$client.exec('ANALYZE')
}

export function getSchemaVersion(db: BetterSQLite3Database<typeof schema>): number {
  const row = db.select().from(appMeta).where(eq(appMeta.key, 'schema_version')).get()
  return row ? Number(row.value) : 0
}

export function setSchemaVersion(db: BetterSQLite3Database<typeof schema>, n: number): void {
  db.insert(appMeta).values({ key: 'schema_version', value: String(n) })
    .onConflictDoUpdate({ target: appMeta.key, set: { value: String(n) } }).run()
}
```

```ts
// drizzle.config.ts
import type { Config } from 'drizzle-kit'
export default { schema: './src/main/db/schema.ts', out: './drizzle', dialect: 'sqlite' } satisfies Config
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/db/client.test.ts`

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: sqlite client with pragmas, ANALYZE, schema version"`

---

### Task 5: Seed (default branch, settings, counters, schema version)

**Files:**
- Create: `src/main/db/seed.ts`
- Test: `tests/main/db/seed.test.ts`

**Interfaces:**
- Consumes: `branches, settings, counters, appMeta` (Task 3), `setSchemaVersion` (Task 4).
- Produces: `seed(db): void` — idempotent; inserts the hidden default branch (id 1, `"المحل"`), the three counters at 0, baseline `settings` (`shop`,`printer`,`backup` = `'{}'`), and sets `app_meta.schema_version = 1`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/db/seed.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations, getSchemaVersion } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { branches, counters } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db) })

it('seeds one branch, three counters, version 1', () => {
  expect(db.select().from(branches).all()).toHaveLength(1)
  expect(db.select().from(counters).where(eq(counters.branchId, 1)).all()).toHaveLength(3)
  expect(getSchemaVersion(db)).toBe(1)
})
it('is idempotent', () => { seed(db); expect(db.select().from(branches).all()).toHaveLength(1) })
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/db/seed.test.ts`

- [ ] **Step 3: Implement** `seed(db)` using `insert(...).onConflictDoNothing()` for the branch, the three counters (`sale`/`return`/`purchase`), and the three `settings` rows; then `setSchemaVersion(db, 1)`.

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/db/seed.test.ts`

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: seed branch, counters, settings, schema version"`

---

### Task 6: `lib/money.ts` (قرش integer, no float in parsing)

**Files:**
- Create: `src/main/lib/money.ts`
- Test: `tests/main/lib/money.test.ts`

**Interfaces:**
- Produces: `formatMoney(piastres: number, opts?: { currency?: boolean }): string`; `parseMoney(input: string): number` (→ integer قرش, integer-only math); `roundHalfUp(rational: number): number` (for controlled rational→قرش rounding, e.g. weighted average / percent discount — never for raw money parsing).

- [ ] **Step 1: Write the failing tests**

```ts
// tests/main/lib/money.test.ts
import { it, expect } from 'vitest'
import { formatMoney, parseMoney, roundHalfUp } from '../../../src/main/lib/money'

it('formats قرش to latin grouped EGP', () => {
  expect(formatMoney(123450)).toBe('1,234.50 ج.م')
  expect(formatMoney(123450, { currency: false })).toBe('1,234.50')
})
it('parses decimals to قرش with integer math only', () => {
  expect(parseMoney('1,234.50')).toBe(123450)
  expect(parseMoney('12.35')).toBe(1235)
  expect(parseMoney('12.3')).toBe(1230)
  expect(parseMoney('12')).toBe(1200)
})
it('rounds rationals half up', () => { expect(roundHalfUp(1234.5)).toBe(1235); expect(roundHalfUp(1234.49)).toBe(1234) })
```

- [ ] **Step 2: Run — expect FAIL.** Run: `npx vitest run tests/main/lib/money.test.ts`

- [ ] **Step 3: Implement (no float multiply in `parseMoney`)**

```ts
// src/main/lib/money.ts
const fmt = new Intl.NumberFormat('ar-EG-u-nu-latn', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function formatMoney(piastres: number, opts: { currency?: boolean } = {}): string {
  const s = fmt.format(piastres / 100) // /100 is display-only, the one sanctioned float
  return opts.currency === false ? s : `${s} ج.م`
}

export function parseMoney(input: string): number {
  const cleaned = input.replace(/[^\d.-]/g, '')
  const neg = cleaned.startsWith('-')
  const [whole = '0', frac = ''] = cleaned.replace('-', '').split('.')
  const piastres = Number(whole || '0') * 100 + Number((frac + '00').slice(0, 2) || '0')
  return neg ? -piastres : piastres
}

export const roundHalfUp = (rational: number): number => Math.floor(rational + 0.5)
```

- [ ] **Step 4: Run — expect PASS.** Run: `npx vitest run tests/main/lib/money.test.ts`

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: money helper (قرش integer, float-free parsing)"`

---

### Task 7: `lib/time.ts` (business-day in Africa/Cairo)

**Files:**
- Create: `src/main/lib/time.ts`
- Test: `tests/main/lib/time.test.ts`

**Interfaces:**
- Produces: `now(): number`; `businessDate(tsMs: number): string` (`YYYY-MM-DD`, pre-06:00 Cairo → previous date); `formatDateTime(tsMs: number): string`.

- [ ] **Step 1: Write the failing tests (boundary + DST)**

```ts
// tests/main/lib/time.test.ts
import { it, expect } from 'vitest'
import { businessDate } from '../../../src/main/lib/time'
it('attributes pre-6am Cairo to the previous day', () => {
  expect(businessDate(Date.UTC(2026, 5, 20, 22, 30))).toBe('2026-06-20') // 01:30 Cairo (EEST)
})
it('attributes post-6am Cairo to the same day', () => {
  expect(businessDate(Date.UTC(2026, 5, 21, 4, 0))).toBe('2026-06-21') // 07:00 Cairo
})
```

- [ ] **Step 2: Run — expect FAIL.** Run: `npx vitest run tests/main/lib/time.test.ts`

- [ ] **Step 3: Implement** with `Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year/month/day/hour, hour12: false })`: read Cairo parts; if the Cairo hour < 6, return the previous calendar date; else the current. DST is handled by the IANA zone. `now()` returns `Date.now()`; `formatDateTime` uses `Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', ... })`.

- [ ] **Step 4: Run — expect PASS.** Run: `npx vitest run tests/main/lib/time.test.ts`

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: business-day time helper in Africa/Cairo"`

---

### Task 8: `lib/arabic-normalize.ts`

**Files:**
- Create: `src/main/lib/arabic-normalize.ts`
- Test: `tests/main/lib/arabic-normalize.test.ts`

**Interfaces:**
- Produces: `normalizeArabic(s: string): string` — builds `items.search_name` and normalizes queries.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/main/lib/arabic-normalize.test.ts
import { it, expect } from 'vitest'
import { normalizeArabic } from '../../../src/main/lib/arabic-normalize'
it('unifies alef/ta-marbuta/alef-maqsura and strips tashkeel', () => {
  expect(normalizeArabic('أحمَد')).toBe('احمد')
  expect(normalizeArabic('عبايّة')).toBe('عبايه')
  expect(normalizeArabic('مصطفى')).toBe('مصطفي')
})
```

- [ ] **Step 2: Run — expect FAIL.** Run: `npx vitest run tests/main/lib/arabic-normalize.test.ts`

- [ ] **Step 3: Implement**

```ts
// src/main/lib/arabic-normalize.ts
export function normalizeArabic(s: string): string {
  return s.replace(/[ً-ْ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim().toLowerCase()
}
```

- [ ] **Step 4: Run — expect PASS.** Run: `npx vitest run tests/main/lib/arabic-normalize.test.ts`

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: arabic search normalization"`

---

### Task 9: `lib/keymap.ts`

**Files:**
- Create: `src/main/lib/keymap.ts`
- Test: `tests/main/lib/keymap.test.ts`

**Interfaces:**
- Produces: `KEYMAP` mapping actions to `{ key, scope }` — `payCash:F2, credit:F3, discount:F4, quickSale:F5, return:F8, closeDay:F9, cancel:Escape`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/lib/keymap.test.ts
import { it, expect } from 'vitest'
import { KEYMAP } from '../../../src/main/lib/keymap'
it('binds the POS function keys', () => {
  expect(KEYMAP.payCash.key).toBe('F2'); expect(KEYMAP.closeDay.key).toBe('F9'); expect(KEYMAP.cancel.key).toBe('Escape')
})
```

- [ ] **Step 2: Run — expect FAIL.** Run: `npx vitest run tests/main/lib/keymap.test.ts`

- [ ] **Step 3: Implement** the `KEYMAP` const with the seven bindings (`scope: 'sale' | 'global'`; `closeDay` global, the rest `sale`).

- [ ] **Step 4: Run — expect PASS.** Run: `npx vitest run tests/main/lib/keymap.test.ts`

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: central keyboard map"`

---

### Task 10: tRPC error envelope (code mapping) + context + barrel + preload

**Files:**
- Create: `src/main/trpc/errors.ts`, `src/main/trpc/context.ts`, `src/main/trpc/router.ts`
- Modify: `src/main/index.ts` (attach `createIPCHandler`), `src/preload/index.ts`
- Test: `tests/main/trpc/errors.test.ts`

**Interfaces:**
- Produces: `appError(code: AppCode, messageKey: string, details?): TRPCError` mapping `AppCode` (`VALIDATION|LOCKED|NOT_FOUND|CONFLICT|INTERNAL`) → a valid `TRPCError.code` (`BAD_REQUEST|UNAUTHORIZED|NOT_FOUND|CONFLICT|INTERNAL_SERVER_ERROR`) while keeping `{ code, messageKey, details }` in `cause`; `Ctx = { db, token: string | null }`; `createContext`; `t`, `router`, `publicProcedure`, `appRouter` (root barrel, append-only), `AppRouter` type, `createCaller(ctx)`.

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/trpc/errors.test.ts
import { it, expect } from 'vitest'
import { appError } from '../../../src/main/trpc/errors'
it('maps app code to a valid trpc code and keeps the envelope', () => {
  const e = appError('LOCKED', 'auth.locked')
  expect(e.code).toBe('UNAUTHORIZED')
  expect((e.cause as any).code).toBe('LOCKED')
  expect((e.cause as any).messageKey).toBe('auth.locked')
})
```

- [ ] **Step 2: Run — expect FAIL.** Run: `npx vitest run tests/main/trpc/errors.test.ts`

- [ ] **Step 3: Implement**

```ts
// src/main/trpc/errors.ts
import { TRPCError } from '@trpc/server'
export type AppCode = 'VALIDATION' | 'LOCKED' | 'NOT_FOUND' | 'CONFLICT' | 'INTERNAL'
const MAP: Record<AppCode, TRPCError['code']> = {
  VALIDATION: 'BAD_REQUEST', LOCKED: 'UNAUTHORIZED', NOT_FOUND: 'NOT_FOUND', CONFLICT: 'CONFLICT', INTERNAL: 'INTERNAL_SERVER_ERROR',
}
export function appError(code: AppCode, messageKey: string, details?: unknown): TRPCError {
  return new TRPCError({ code: MAP[code], message: messageKey, cause: { code, messageKey, details } })
}
```

`trpc/trpc.ts` (the tRPC primitives base — no router imports, so sub-routers import `router`/`publicProcedure`/`protectedProcedure` from here without a cycle): `initTRPC.context<Ctx>().create({ transformer: superjson, errorFormatter({ shape, error }) { return { ...shape, data: { ...shape.data, app: error.cause } } } })`; export `router`, `publicProcedure` (and, from Task 12, `protectedProcedure`). `trpc/router.ts` is the **aggregation barrel only**: it imports every sub-router (`settings`, then Plans 1–4's), assembles `appRouter = router({ settings, … })`, **re-exports** `router`/`publicProcedure`/`protectedProcedure` from `./trpc` for convenience, and exports `type AppRouter` + `createCaller = (ctx: Ctx) => appRouter.createCaller(ctx)`. (Sub-routers MUST import primitives from `../trpc/trpc`, not the barrel — the barrel imports them, so a barrel import from a sub-router is a load-order cycle; tests and type-only consumers still import `createCaller`/`AppRouter` from `../trpc/router`.) `context.ts`: `createContext` builds `{ db, token: getActiveToken() }` — the unlock session is held Main-side (electron-trpc 0.7.1 carries no per-request token). Wire `createIPCHandler({ router: appRouter, windows: [win], createContext })` in `index.ts`; expose the electron-trpc bridge in `preload/index.ts`.

- [ ] **Step 4: Run — expect PASS.** Run: `npx vitest run tests/main/trpc/errors.test.ts`

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: trpc error envelope with code mapping, context, preload bridge"`

---

### Task 11: i18n typed dictionary + `t()`

**Files:**
- Create: `src/renderer/i18n/ar.ts`, `src/renderer/i18n/index.ts`
- Test: `tests/renderer/i18n.test.ts`

**Interfaces:**
- Produces: `dict` (nested const), `TKey` (dotted-path union), `t(key: TKey): string`; re-exports `formatMoney`/`formatDateTime`. A missing key is a **TypeScript error**.

- [ ] **Step 1: Write the failing test**

```ts
// @vitest-environment jsdom
// tests/renderer/i18n.test.ts
import { it, expect } from 'vitest'
import { t } from '../../src/renderer/i18n'
it('resolves a dotted key', () => { expect(t('nav.sale')).toBe('البيع') })
```

- [ ] **Step 2: Run — expect FAIL.** Run: `npx vitest run tests/renderer/i18n.test.ts`

- [ ] **Step 3: Implement** `ar.ts` seeded with `nav.*` (the 9 screen labels) + `common.*`; `index.ts` derives `TKey` via a recursive `DottedKeys<T>` type and `t()` walks the path. Re-export `formatMoney`/`formatDateTime` from `lib` so the renderer never imports raw `Intl`.

- [ ] **Step 4: Run — expect PASS + typecheck.** Run: `npx vitest run tests/renderer/i18n.test.ts && npx tsc --noEmit`

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: typed arabic i18n with compile-time keys"`

---

### Task 12: Unlock-token store + PIN gate + `protectedProcedure`

**Files:**
- Create: `src/main/auth/tokens.ts`, `src/main/lib/pin.ts`
- Modify: `src/main/trpc/router.ts` (add `protectedProcedure`)
- Test: `tests/main/auth/tokens.test.ts`, `tests/main/lib/pin.test.ts`

**Interfaces:**
- Consumes: `appError` (Task 10).
- Produces: token store — `issueToken(ttlMs?): string`, `validateToken(token: string | null): boolean`, `revokeToken(token): void`, `__resetTokens()` (test helper); PIN — `hashPin(pin): string`, `verifyPin(pin, hash): boolean`, `isPinConfigured(db): boolean`, attempt-lockout `registerAttempt(ok): void` / `isLockedOut(): boolean`; `protectedProcedure` — **open while no PIN is configured** (optional-PIN model, ق-14); once a PIN exists it rejects with `appError('LOCKED','auth.locked')` unless `validateToken(ctx.token)`.

- [ ] **Step 1: Write the failing tests**

```ts
// tests/main/auth/tokens.test.ts
import { it, expect, beforeEach } from 'vitest'
import { issueToken, validateToken, revokeToken, __resetTokens } from '../../../src/main/auth/tokens'
beforeEach(() => __resetTokens())
it('validates a live token and rejects unknown/expired/null', () => {
  const tk = issueToken(1000)
  expect(validateToken(tk)).toBe(true)
  expect(validateToken('nope')).toBe(false)
  expect(validateToken(null)).toBe(false)
  revokeToken(tk); expect(validateToken(tk)).toBe(false)
})
```

```ts
// tests/main/lib/pin.test.ts
import { it, expect } from 'vitest'
import { hashPin, verifyPin } from '../../../src/main/lib/pin'
it('verifies correct and rejects wrong pin', () => {
  const h = hashPin('1234'); expect(verifyPin('1234', h)).toBe(true); expect(verifyPin('0000', h)).toBe(false)
})
```

- [ ] **Step 2: Run — expect FAIL.** Run: `npx vitest run tests/main/auth tests/main/lib/pin.test.ts`

- [ ] **Step 3: Implement**

```ts
// src/main/auth/tokens.ts
import { randomUUID } from 'crypto'
const store = new Map<string, number>() // token -> expiresAtMs
export function issueToken(ttlMs = 15 * 60 * 1000): string {
  const token = randomUUID(); store.set(token, Date.now() + ttlMs); return token
}
export function validateToken(token: string | null): boolean {
  if (!token) return false
  const exp = store.get(token)
  if (exp === undefined || exp < Date.now()) { store.delete(token); return false }
  return true
}
export function revokeToken(token: string): void { store.delete(token) }
export function __resetTokens(): void { store.clear() }
```

`pin.ts`: `hashPin` uses `crypto.scryptSync(pin, salt, 64)` storing `${salt}:${hex}`; `verifyPin` recomputes and compares with `crypto.timingSafeEqual`; `isPinConfigured(db)` returns true when a `settings.pin` hash row exists; an in-memory counter locks for `30s * 2^(floor(attempts/5)-1)` after every 5 failures. In `trpc/trpc.ts` (the primitives base): `protectedProcedure = publicProcedure.use(({ ctx, next }) => { if (isPinConfigured(ctx.db) && !validateToken(ctx.token)) throw appError('LOCKED', 'auth.locked'); return next() })` — so books/reports/settings stay open until the owner sets a PIN, and lock thereafter. (This makes first-`setPin` reachable without a token.)

- [ ] **Step 4: Run — expect PASS.** Run: `npx vitest run tests/main/auth tests/main/lib/pin.test.ts`

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: unlock-token store and scrypt pin gate"`

---

### Task 13: Port the 16 design primitives (money props in قرش)

**Files:**
- Create: `src/renderer/components/index.ts` + `src/renderer/components/**` (16)
- Test: `tests/renderer/components/{Button,MoneyAmount}.test.tsx`

**Interfaces:**
- Produces: the published components with the prop contracts from `design/components/**/*.d.ts`, **except money props take integer قرش** (`MoneyAmount.value`, `StatCard.value` when `money`, `TotalPanel.total`, …) and render via `formatMoney`. Names: `Button, Input, SearchBarcodeInput, MoneyAmount, Badge, DebtAgeBadge, StatCard, Toast, EmptyState, BackupPill, InvoiceTable, TotalPanel, QuickGrid, VariantPicker, LedgerCard, PaymentModal`.

- [ ] **Step 1: Write the failing tests**

```tsx
// @vitest-environment jsdom
// tests/renderer/components/MoneyAmount.test.tsx
import { render, screen } from '@testing-library/react'
import { it, expect } from 'vitest'
import { MoneyAmount } from '../../../src/renderer/components'
it('renders قرش as latin grouped EGP', () => {
  render(<MoneyAmount value={324000} tone="in" />) // 324000 قرش = 3,240.00
  expect(screen.getByText(/3,240\.00/)).toBeTruthy()
})
```

(Add `Button.test.tsx` asserting the label + `fKey` badge render.)

- [ ] **Step 2: Run — expect FAIL.** Run: `npx vitest run tests/renderer/components`

- [ ] **Step 3: Port each component** using `design/components/<group>/<Name>.jsx` as the behavioural reference and its `.d.ts` as the binding contract; replace raw values with tokens (`var(--…)`), build modals (`PaymentModal`) on `@radix-ui/react-dialog` (focus trap, Escape, a11y) composed with the `cn` helper, keep Arabic-facing strings as **props**, and route every money value through `formatMoney` (so all callers pass قرش). Export all from `components/index.ts`.

- [ ] **Step 4: Run — expect PASS + lint clean.** Run: `npx vitest run tests/renderer/components && npx oxlint --config .oxlintrc.json src/renderer/components`

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: port design primitives onto tokens, money props in قرش"`

---

### Task 14: App shell — Sidebar, TopBar, routing, lock, settings registry

**Files:**
- Create: `src/renderer/lib/trpc.ts` (the renderer tRPC client — **the single Renderer↔Main seam**), `src/renderer/app/{Shell,Sidebar,TopBar,LockScreen}.tsx`, `src/renderer/app/nav.ts`, `src/renderer/app/settings/registry.ts`, `src/renderer/stores/root.ts`
- Modify: `src/renderer/main.tsx` (wrap the tree in `trpc.Provider` + `QueryClientProvider`)
- Test: `tests/renderer/app/shell.test.tsx`

**Interfaces:**
- Consumes: components barrel (Task 13), `t` (Task 11), `KEYMAP` (Task 9); the main `AppRouter` **type only** (`import type`, erased at build — the one sanctioned `src/main/**` reference, isolated to `lib/trpc.ts`).
- Produces: **`src/renderer/lib/trpc.ts`** exporting `trpc = createTRPCReact<AppRouter>()`, `makeTrpcClient()` (electron-trpc `ipcLink` + superjson), and the inferred type helpers `RouterInputs = inferRouterInputs<AppRouter>` / `RouterOutputs = inferRouterOutputs<AppRouter>` — **every renderer screen/store in Plans 1–4 imports `trpc`/types from here and nowhere else** (Cross-Plan Seam, kernel §Renderer↔Main boundary). `NAV_ITEMS` (append-only: `{ key, labelKey, icon }` × 9), `registerSettingsPanel(panel)` + `settingsPanels` (append-only), `useAppStore` (`{ lockState, route, drawerBalance }`), `<Shell/>` whose **root element carries `dir="rtl"`**.

- [ ] **Step 1: Write the failing test (assert on the rendered RTL root, not document)**

```tsx
// @vitest-environment jsdom
// tests/renderer/app/shell.test.tsx
import { render, screen } from '@testing-library/react'
import { it, expect } from 'vitest'
import { Shell } from '../../../src/renderer/app/Shell'
it('renders an RTL shell with the sale nav label', () => {
  const { container } = render(<Shell />)
  expect(container.querySelector('[dir="rtl"]')).not.toBeNull()
  expect(screen.getByText('البيع')).toBeTruthy()
})
```

- [ ] **Step 2: Run — expect FAIL.** Run: `npx vitest run tests/renderer/app/shell.test.tsx`

- [ ] **Step 3: Implement.** First `src/renderer/lib/trpc.ts`: `export const trpc = createTRPCReact<AppRouter>()` (with `import type { AppRouter } from '../../main/trpc/router'`), `export const makeTrpcClient = () => trpc.createClient({ links: [ipcLink({ transformer: superjson })] })` (electron-trpc renderer `ipcLink`), and `export type RouterInputs = inferRouterInputs<AppRouter>` / `export type RouterOutputs = inferRouterOutputs<AppRouter>`. Wrap the root in `main.tsx`: `<trpc.Provider client={makeTrpcClient()} queryClient={qc}><QueryClientProvider client={qc}><Shell/></QueryClientProvider></trpc.Provider>` (`qc = new QueryClient()`). Then `nav.ts` (`NAV_ITEMS`, 9 keys + Lucide icon names: shopping-cart, package, notebook-tabs, truck, receipt-text, wallet, moon, chart-no-axes-column, settings), `Sidebar.tsx` (right-anchored, wordmark, active bar, lock button), `TopBar.tsx` (drawer-balance pill + `BackupPill`), `LockScreen.tsx` (PIN pad + sale-only entry), `settings/registry.ts` (append-only array + `registerSettingsPanel`), `stores/root.ts` (Zustand), `Shell.tsx` (root `<div dir="rtl">` composing them + a route switch; the settings route renders `settingsPanels`). Register the Wave-0 `ShopData` and `Pin` panels in Task 15.

- [ ] **Step 4: Run — expect PASS.** Run: `npx vitest run tests/renderer/app/shell.test.tsx`

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: app shell with nav, lock, settings panel registry"`

---

### Task 15: Settings router + publish the FULL contract manifest (Wave 0 exit gate)

**Files:**
- Create: `src/main/routers/settings.ts`, `src/renderer/app/settings/{ShopDataPanel,PinPanel}.tsx`
- Modify: `src/main/trpc/router.ts` (register `settings` on the barrel)
- Create: `docs/superpowers/plans/contracts/manifest.md`
- Test: `tests/main/routers/settings.test.ts`

**Interfaces:**
- Consumes: `db`, `publicProcedure`/`protectedProcedure`, `issueToken`/`validateToken`, `hashPin`/`verifyPin`, `settings` table.
- Produces: `settingsRouter` = `{ getShop (public) → Shop, setShop (protected, zod { name, address?, phone?, taxId?, commercialReg? }), unlock (public, zod { pin }) → { token }, setPin (protected, zod { pin }) }`, registered as `appRouter.settings`.

- [ ] **Step 1: Write the failing test (using a real issued token)**

```ts
// tests/main/routers/settings.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { __resetTokens } from '../../../src/main/auth/tokens'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); __resetTokens() })

it('allows protected calls when no PIN is configured (optional PIN)', async () => {
  const caller = createCaller({ db, token: null })
  await caller.settings.setShop({ name: 'محل الحاج سامي' })
  expect((await caller.settings.getShop()).name).toBe('محل الحاج سامي')
})
it('sets the first PIN without a token, then locks the books', async () => {
  const open = createCaller({ db, token: null })
  await open.settings.setPin({ pin: '1234' })                          // first set: allowed (no PIN yet)
  await expect(open.settings.setShop({ name: 'x' })).rejects.toThrow() // now locked
  const { token } = await open.settings.unlock({ pin: '1234' })
  await createCaller({ db, token }).settings.setShop({ name: 'محل الحاج سامي' })
  expect((await createCaller({ db, token }).settings.getShop()).name).toBe('محل الحاج سامي')
})
it('rejects unlock with the wrong PIN once configured', async () => {
  await createCaller({ db, token: null }).settings.setPin({ pin: '1234' })
  await expect(createCaller({ db, token: null }).settings.unlock({ pin: '0000' })).rejects.toThrow()
})
```

- [ ] **Step 2: Run — expect FAIL.** Run: `npx vitest run tests/main/routers/settings.test.ts`

- [ ] **Step 3: Implement** `settingsRouter` (`getShop` public; `setShop` protected; `unlock` public — checks `isLockedOut()`, verifies PIN via `verifyPin` against the stored `settings.pin` hash, throws `appError('LOCKED','auth.locked')` on mismatch/lockout, else returns `{ token: issueToken() }`; `setPin` protected — because `protectedProcedure` is open until a PIN exists, this lets the owner set the **first** PIN without a token and requires unlock to change it thereafter, storing `hashPin(pin)` in `settings.pin`), register it on the barrel, and build `ShopDataPanel`/`PinPanel`, registering them into the settings registry.

- [ ] **Step 4: Run — expect PASS.** Run: `npx vitest run tests/main/routers/settings.test.ts`

- [ ] **Step 5: Publish the FULL frozen procedure matrix.** Write `contracts/manifest.md` enumerating **every public procedure for all domains and services** — Plans 1–4 implement these exact names/shapes and may refine internals but **must not invent or rename public procedures**. Minimum content:

  - **settings** (built here): `getShop()→Shop`, `setShop(ShopInput)*`, `unlock({pin})→{token}`, `setPin({pin})*`
  - **pos**: `searchItems({q})→ItemHit[]`, `saveSale(SaleDraft)→{invoice}`, `saveReturn(ReturnDraft)→{invoice}`, `getInvoice({id})→InvoiceDetail`, `findReturnable({q})→InvoiceDetail[]`, `getDraft()→SaleDraft|null`, `setDraft(SaleDraft)`, `clearDraft()`
  - **inventory** (all *): `listItems({filter?})→ItemRow[]`, `getItem({id})→ItemDetail`, `createItem(ItemInput)→{id}`, `updateItem(ItemPatch)`, `createModel(ModelWizard)→{id,variantCount}`, `listVariants({itemId})→Variant[]`, `adjustStock(AdjustInput)→{id}`
  - **parties** (all *): `listCustomers()→LedgerRow[]`, `getCustomer({id})→PartyDetail`, `createCustomer(PartyInput)→{id}`, `customerStatement({id})→StatementLine[]`, `collect({customerId,amount,note?})→{movementId}`, `listSuppliers()→LedgerRow[]`, `getSupplier({id})→PartyDetail`, `createSupplier(PartyInput)→{id}`, `supplierStatement({id})→StatementLine[]`, `pay({supplierId,amount,note?})→{movementId}`, `savePurchase(PurchaseDraft)→{purchase}`
  - **cash** (all *): `listMovements({filter?})→Movement[]`, `drawerBalance()→{piastres}`, `deposit({amount,note?})→{id}`, `ownerDraw({amount,note?})→{id}`, `recordExpense({amount,category,note?})→{id}`, `reverse({movementId,note})→{id}`
  - **close** (all *): `getExpected()→{opening,expected,breakdown}`, `closeDay({counted,note?})→{dayClose}`, `lastClose()→DayClose|null`
  - **reports** (all *): `daySummary({date?})→DaySummary`, `monthlyPnl({month})→Pnl`, `topItems({period})→{bySales[],byMargin[]}`, `lowStock()→LowStockRow[]` (variant-granular), `debtAging()→AgingRow[]`, `cashStatement({filter})→CashStatementRow[]` (distinct from cash.listMovements' `Movement`), `exportCsv({report,period,dir})→{path}` (`dir` from a Main save dialog)
  - **services** — `backup`: `status()`, `snapshotNow()`, `listSnapshots()`, `restore({path,confirm?})` (preview-only without `confirm` → `{previewed}`; destructive swap with `confirm:true` → `{restored:true}`), `drill()`; `printing`: `printReceipt({invoiceId})`, `testPage()`, `getPrinters()`; `license`: `status()`, `deviceCode()`, `activate({licenseFile})`, `trialState()`; `updater`: `check()` (mutation), `status()` (query)

  For each, record the **zod input + output shape**, the **error `messageKey`s** it may throw, and the **`i18n` namespace** it owns (`pos.*`, `inventory.*`, `parties.*`, `cash.*`, `close.*`, `reports.*`, `settings.*`, `backup.*`, `printing.*`, `license.*`, `updater.*`, plus shared `nav.*`/`common.*`/`auth.*`). Mark every procedure that requires a valid unlock token with `*` (protected). The `settings` procedures are the worked example; the rest are filled in **now** from the shapes above so the interface is frozen before any vertical begins.

- [ ] **Step 6: Wave 0 exit gate (hard — no Plan-1 vertical starts until all pass)**

Run, expect all green:
```bash
npx tsc --noEmit
npx vitest run
npx oxlint --config .oxlintrc.json src/renderer
npm run build
```
Confirm: schema migrates + seeds + `ANALYZE` ran; the shell renders RTL with tokens; the adherence lint runs; and `contracts/manifest.md` enumerates **all** domains/services and is reviewed.

- [ ] **Step 7: Commit**: `git add -A && git commit -m "feat: settings router and full frozen contract manifest"`

---

## Cross-Plan Seam Contract (frozen — Plans 1–4 implement/consume these EXACT signatures)

The procedure matrix freezes the *public* surface; these internal seams freeze the *cross-plan* surface. The owning plan implements the exact signature; consuming plans import it unchanged and never redefine it. (Added after cross-plan review; freezing these is what lets the four phase-plans mesh.)

**Shared transaction helpers — `src/main/lib/cash-core.ts` (owned by Plan 1):**
- `recordMovement(tx, input): { id: number }` — `input: { branchId: number; type: MovementType; amount: number; refKind?: string; refId?: number; reversesMovementId?: number; expenseCategory?: ExpenseCategory; note?: string; createdAt: number }`. `createdAt` is **required** (callers pass `now()`); the first arg is the transaction handle `tx`. Inserts the row, returns `{ id }` (callers that need the id destructure: `const { id } = recordMovement(...)`), and calls `assertDayOpen` internally. Used by Plan 1 (`sale_cash`, `return_refund`, `deposit`, `ownerDraw`, `reverse`) and Plan 2 (`customer_payment` via `collect`, `supplier_payment` via `pay`, `expense` via `recordExpense`, `purchase_cash` via `savePurchase`).
- `drawerBalance(db, branchId): { piastres: number }` — branch-filtered (`WHERE branch_id = ?`).
- `assertDayOpen(tx, branchId, businessDate): void` — throws `appError('CONFLICT','close.dayLocked')` if `businessDate` is already closed. This is the **only** day-open guard (there is no `guardOpenDay`). Plan 2 calls `assertDayOpen(tx, branchId, businessDate(now()))` directly only for non-movement writes (`savePurchase`); movement writes are already guarded inside `recordMovement`.
- `bumpCounter(tx, branchId, kind): number` — `kind: 'sale' | 'return' | 'purchase'`; gapless per-`(branch,kind)` counter via the drizzle query builder `tx.update(counters).set({ value: sql\`value + 1\` }).where(...).returning({ value: counters.value }).get()` (**not** a raw `tx.get(sql\`...RETURNING\`)`). Returns the new number. Exported (not module-scoped).
- `addToCustomerBalance(tx, customerId, delta): void` — adds `delta` قرش to `customers.balance`.

**`saveSale` credit seam (built by Plan 1; relaxed by Plan 2):** Plan 1's `saveSale` writes the **real** `customerId: input.customerId ?? null` and `onCredit: input.onCredit`, and in the `onCredit > 0` branch calls `addToCustomerBalance`. Plan 1 **guards** it with two zod `.refine()` calls (in Phase 1): `onCredit === 0` and `customerId == null`. The money leg and the helper exist from Phase 1; **Phase 2 edits only the `.refine()` calls** (removes the cash-only pins; adds the single `onCredit > 0 ⇒ customerId != null`). The balance `paidCash + onCredit === total` is enforced in `saveSale`'s BODY (it computes `total` and throws `pos.errors.unbalanced`) — `total` is not a schema field, so it is never a `.refine()` predicate. Phase 2 does not re-list `saleDraftSchema`'s object fields and does not add the balance write (already present).

**i18n ownership:** `pos.*` (incl. `pos.errors.unbalanced`) is owned by Plan 1's `ar.ts` append; Plan 2 appends `pos.errors.creditNeedsCustomer` to the pos namespace (append-only) plus its own `parties.*`/`cash.*`. No typed key is referenced before it is appended.

**Backup snapshot/restore seam — `src/main/services/backup/` (owned by Plan 1):** router `snapshotNow()→{ local: string; usb: string | null }` and `restore({ path, confirm? })` — **preview-only** when `confirm` is absent/false (`→{ previewed: BackupManifest }`, reads the snapshot manifest, touches nothing), a **destructive swap** when `confirm: true` (`→{ restored: true }`, closes the live handle and runs the `restoreSnapshot` engine fn). Engine functions (also Plan 1, built with tests) — **frozen two-arg signatures**: `takeSnapshot(db, destPath): { path: string; manifest: BackupManifest }` and `restoreSnapshot(livePath, snapshotPath): Promise<void>` — the **destructive** swap (rename live→`.pre-restore.bak`, copy snapshot, `integrity_check`, reopen). Plan 1's one-click restore (the `confirm: true` branch) uses `restoreSnapshot`; Plan 4's updater rollback consumes both. **Consumers never call these zero-/one-arg — they bind `db`/`livePath`/`destPath` at the wiring site (see Updater deps below).**

**Updater deps (Plan 4 wires against Plan 1's surface — adapt at the call site, never fork):** the adapters BIND Plan 1's two-arg engine fns: `snapshotNow: async () => ({ path: takeSnapshot(db, genPreUpdatePath()).path })` and `restoreSnapshot: (snapshotPath) => restoreSnapshot(livePath, snapshotPath)` (so the updater's `restoreSnapshot(path)` surface stays one-arg while Plan 1's stays two-arg). `installNow` captures the snapshot path and **persists it to `app_meta.pending_update_snapshot` before `quitAndInstall`** (via an injected `persistPendingSnapshot(path)`), because the process exits before the migration runs. `runPostUpdateMigration(db, snapshotPath, { restoreSnapshot, migrate })` takes an **injectable** `migrate` fn (so the rollback path is tested by injecting a throwing stub — never by mutating `process.cwd`), runs the migration inside `db.transaction(...)`, and on failure calls `restoreSnapshot(snapshotPath)` and returns `{ ok:false, rolledBack:true }`. A `restoreSnapshot`-throws case is also tested. **On next launch** the host reads `app_meta.pending_update_snapshot`; if set, it runs `runPostUpdateMigration(db, thatPath, …)` and **clears the key after the result (success OR rollback)**.

**License router (single namespace, single file `src/main/services/license/index.ts`):** Plan 1 creates `licenseRouter` with `trialState()→TrialState`, `TrialState = { firstRunAt: number; daysLeft: number; expired: boolean; clockRolledBack: boolean; readOnly: boolean }` (`firstRunAt = max(db, signedStore)` for tamper resistance), and registers `license` on the barrel **once**. Plan 4 **extends the same `licenseRouter` in place** — appends `status()`, `deviceCode()`, `activate({licenseFile})` — and does **not** create `routers/license.ts` and does **not** re-register `license`. `status().mode` derives from `trialState()`. The renderer's `useAppStore.readOnly` keeps reading `trialState().readOnly`.

**`cash.deposit` writes `type='opening_deposit'`** (the only deposit-like movement type), so the opening balance is attributable at day-close.

**`Movement` vs report rows:** Plan 1 owns `Movement` (ledger view, includes `runningBalance`) for `cash.listMovements`. Plan 3's `reports.cashStatement` returns the distinct `CashStatementRow` (signed report row). Never reuse the bare name across both.

**Invariant suite (owned by Plan 2; consumed by Plan 3):** Plan 2 authors `src/main/lib/invariants.ts` `checkInvariants(db, branchId): InvariantResult` + `tests/main/invariants/*.test.ts` (build-failing). Equations: drawer = Σ signed movements; each **customer** balance = Σ `on_credit` − Σ `customer_payment`; each **supplier** balance = Σ `purchase.on_credit` − Σ `supplier_payment`; each unit qty = Σ purchases − Σ sales + Σ returns ± Σ adjustments. Fixtures must exercise a credit purchase + partial supplier payment (so the supplier branch is non-vacuous). Plan 1's `closeDay` runs only a **light** inline drawer check (drawer === Σ signed movements for the branch) and writes the result to `app_meta`/the snapshot manifest. Plan 3 **imports** `checkInvariants` and does not re-author it.

**Debt model (no per-invoice allocation table in v1):** `collect` records a `customer_payment` movement and reduces `customers.balance`; it stores no per-invoice allocation. Both Plan 2's `customerAgeDays` and Plan 3's `debtAging` **reconstruct** open-per-invoice FIFO via a shared pure helper `reconstructAging(creditInvoices, payments)` in `src/main/lib/books-math.ts` (owned by Plan 2, consumed by Plan 3); the unused `allocateCollectionFifo` is replaced by it. Invariant: `customers.balance = Σ on_credit charges − Σ customer_payment`. Return invoices' negative `on_credit` count as negative charges in **both** the invariant and aging (they must agree).

**`provisionalCost` flag:** `invoice_lines.provisional_cost` (0/1) is set by Plan 1's `saveSale` when a line's cost snapshot is taken at stock ≤ 0. Plan 3's `monthlyPnl`/`topItems` surface the count/flagged subtotal of provisional-cost lines (a `reports.*` note) rather than silently distorting margin.

**Renderer↔Main boundary:** renderer screens/stores **never** import from `src/main/**`. All wire types come from the tRPC `AppRouter` via `inferRouterOutputs`/`inferRouterInputs` (a `src/renderer/lib/trpc.ts` client). `parseMoney` (like `formatMoney`/`formatDateTime`) is re-exported from the renderer `i18n/index.ts`; renderer code imports money utils from there only.

**Settings storage:** `settings.setShop` persists `settings['shop'] = JSON.stringify({ name, phone?, address?, taxId?, commercialReg? })`; readers (`printing.readShop`, the first-run wizard) parse that exact shape via a shared accessor.

---

## Self-Review

**Spec coverage (Wave 0 / §6):** scaffold + flags + pure security module + test harness (T1) · tokens/RTL/lint (T2) · full 16-table schema with balance/sign/reversal-note CHECKs, parents-first (T3) · client + pragmas + ANALYZE + schema version (T4) · seed + version (T5) · money/time/normalize/keymap (T6–T9) · tRPC error envelope with valid-code mapping + context + barrel + preload (T10) · typed i18n (T11) · unlock-token store + PIN + `protectedProcedure` (T12) · 16 component ports, money in قرش (T13) · shell + nav + settings registry (T14) · settings router + **full** contract manifest + exit gate (T15). All Wave 0 deliverables map to a task.

**Reviewer notes applied:** (1) full cross-domain manifest in T15; (2) schema (T3) precedes client (T4), `getSchemaVersion` implemented, `app_meta.schema_version` seeded; (3) jsdom + Testing Library deps + `vitest.config.ts` + setup in T1, shell test asserts a rendered RTL root in T14; (4) pure `window.ts` split from side-effectful `index.ts` in T1; (5) money props standardized on قرش, MoneyAmount test `value={324000}` in T13; (6) float-free `parseMoney` in T6; (7) real token store with expiry + validation in T12, settings test uses a real `issueToken()` in T15; (8) `appError` maps to valid `TRPCError.code` in T10; (9) reversal-note + return-sign CHECKs, parents-first ordering, `ANALYZE` after migrations in T3/T4.

**Round-2 notes applied:** PIN bootstrap — `protectedProcedure` is open until `isPinConfigured(db)`, so the first `setPin` needs no token and the books lock only after a PIN is set (T12), with no-PIN/first-PIN/locked/wrong-PIN tests (T15); invoice uniqueness → `(branch_id, kind, no)` to resolve the per-kind-counter collision (a deliberate correction of TECH's literal `(branch_id, no)` index), plus `purchases(branch_id, no)` UNIQUE and a coexist test (T3); `inv_sign` now mirrors **all** financial fields negative for returns (subtotal/total/paid_cash/on_credit + nullable discount_value) with a positive-paid_cash failing test (T3); Radix `Dialog` + `clsx`/`tailwind-merge` `cn` util added (T1/T2/T13); exactly-one `item_id`/`variant_id` CHECK on `purchase_lines` and `stock_adjustments` with a failing test (T3).

**Type consistency:** `openDb/runMigrations/getSchemaVersion/setSchemaVersion/seed` align T3–T5; `Ctx = { db, token }`, `appError(code,messageKey,details?)`, `createCaller(ctx)`, `protectedProcedure` consistent T10/T12/T15; `issueToken/validateToken/__resetTokens` consistent T12/T15; `NAV_ITEMS/registerSettingsPanel/useAppStore` from T14 consumed by later plans via the barrel; money components take قرش everywhere (T6/T13, Global Constraints).

**Round-3 (cross-plan reconciliation) applied:** added the **Cross-Plan Seam Contract** (recordMovement/drawerBalance/assertDayOpen/bumpCounter/addToCustomerBalance; the saveSale credit seam; the single-file unified license router; the takeSnapshot/restoreSnapshot backup engine + updater wiring; the Movement vs CashStatementRow split; the Plan-2-owned invariant suite consumed by Plan 3; the no-allocation FIFO debt model via reconstructAging; the renderer↔main boundary; settings['shop'] storage shape). Amended the schema (mv_signed admits `close_adjustment`; `suppliers.phone`; `dayCloses` UNIQUE(branch_id,business_date); `invoice_lines.provisional_cost`) and the manifest (`lowStock→LowStockRow[]`, `cashStatement→CashStatementRow[]`, `exportCsv` adds `dir`, `updater.check` mutation / `status` query). Schema changes are direct edits because Plan 0 is pre-execution — not migrations.
