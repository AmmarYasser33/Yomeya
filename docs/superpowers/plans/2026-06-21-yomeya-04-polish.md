# Phase 4 — Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Yomeya beta-ready by adding thermal receipt printing, fully-offline Ed25519 license activation, auto-update with rollback-safe migrations, and a complete first-run/onboarding/support layer — all on top of the frozen Wave 0 kernel and Plan 1's backup + trial state.

**Architecture:** Four independent verticals, each a Main-process service + tRPC router slice + (where it has UI) one or more renderer screens/settings-panels, wired into the kernel's append-only registries. Printing renders an HTML receipt in a hidden `BrowserWindow` and rasterizes it; the license service verifies a node-locked signed file locally in <50ms with zero network; the updater wraps `electron-updater` and gates every install behind a backup snapshot + a transactional migration with auto-rollback; onboarding adds a 4-step wizard, an F1 help overlay, sticker generation, and a log-export action.

**Tech Stack:** Electron 42.x, electron-vite, TypeScript, React, Tailwind (RTL), tRPC (electron-trpc), zod, superjson, better-sqlite3 + Drizzle, Zustand, Vitest, Testing Library + jsdom. New libs: `electron-pos-printer`, `node-thermal-printer`, `electron-updater`, `node-machine-id`, `bwip-js`, `electron-log`, and Node's built-in `crypto` (Ed25519 verify) + `safeStorage`.

## Global Constraints

- Money = INTEGER قرش everywhere — DB, IPC, and every money component prop; convert only via `formatMoney`. No float in any financial path; the only sanctioned float is the single `/100` inside `formatMoney`.
- Time = INTEGER unix-ms UTC; only `lib/time.ts` formats and derives `business_date`; the midnight calendar-day boundary is computed in the fixed IANA zone `Africa/Cairo`.
- All UI text comes from typed `i18n` keys; zero Arabic string literals in components; code identifiers are English.
- Doc-silence: shipped code and commit messages reference no design/tech/product doc and no decision code (`ق`/`ت`/`§`/`ث`). Comments are lean — only the non-obvious earns one.
- Append-only financials: no UPDATE/DELETE on `invoices`/`cash_movements`; corrections are reversing entries (`reverses_movement_id` + a mandatory note).
- One atomic DB transaction per money operation; gapless per-kind counters via `UPDATE…RETURNING` inside the txn; a mid-failure leaves zero effect and reserves no number.
- Semantic design tokens only (green=in, red=out/overdue/destructive, amber=non-blocking warn); icons always paired with an Arabic label; no gradients/blur/bounce.
- Security flags non-negotiable: `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`; strict CSP `default-src 'self'`; zod on every IPC input. Secrets (license, signed `first_run_at`, Drive token) via `safeStorage`; PIN = scrypt verified in Main.
- **Execution model (reconciled 2026-06-30):** branch Plan 4 from **`development`** — the live trunk where Plans 1–3 and all post-Plan-3 fixes actually landed (NOT `yomeya-kernel`/`yomeya-books`, which are stale snapshots missing those fixes and the seams Plan 4 consumes). The "code is truth" rule (CLAUDE.md) governs on any conflict, so where this plan or the frozen manifest disagree with the code, follow the code. Parallel per-vertical worktrees are optional; what is binding is the append-only shared-file discipline below.
- Collision discipline: each vertical owns its router + screen folder + store slice + i18n keys + tests; the shared files (`trpc/router.ts` barrel, `NAV_ITEMS`, `i18n/ar.ts`, the Zustand root, `drizzle/` migrations) are APPEND-ONLY — append entries, never rewrite (and MERGE into a pre-existing namespace object rather than re-opening its key). Settings panels are NOT registered by editing the registry file: each panel **self-registers** with a module-scope `registerSettingsPanel({ key, titleKey, Component })` call at the bottom of its own `.tsx`, and is activated by a side-effect `import` line appended to `src/renderer/app/settings/index.ts` (the `ShopDataPanel`/`PinPanel`/`BackupPanel` pattern). The registry's panel type is `{ key: string; titleKey: TKey; Component: ComponentType }` — note `titleKey` and capital `Component`. Any schema change is a NEW numbered drizzle migration (the base is now `0000` + `0001`; the next is `0002`), never an edit to an existing migration.
- The license local check makes NO network calls; activation end-to-end "done" waits on the Keygen droplet acceptance check (external ops). Updater real auto-update waits on S3/CloudFront hosting (external ops). The barcode-sticker feature is gated on the abaya-sticker beta confirmation.

## File Structure

| Path | Responsibility |
| --- | --- |
| `src/main/services/printing/render.ts` | Pure receipt-HTML builder + ESC `p` drawer-kick byte sequence (no Electron) |
| `src/main/services/printing/print.ts` | Hidden-`BrowserWindow` raster print: electron-pos-printer primary + node-thermal-printer fallback + printer enumeration |
| `src/main/routers/printing.ts` | tRPC `printing` router: `printReceipt`/`testPage`/`getPrinters` |
| `src/renderer/screens/settings/panels/PrinterPanel.tsx` | Printer settings panel (width, drawer-kick, test page) |
| `src/main/services/license/fingerprint.ts` | Pure device-fingerprint derivation (node-machine-id + MAC/volume fallback hash) |
| `src/main/services/license/verify.ts` | Pure Ed25519 verify + payload decode + node-lock + expiry check (<50ms, no I/O) |
| `src/main/services/license/store.ts` | `safeStorage` persistence of the activated license blob; consumes Plan 1 trial state |
| `src/main/services/license/index.ts` | **Owned by Plan 1** — `licenseRouter` with `trialState()`. Plan 4 EXTENDS it in place: appends `status()`/`deviceCode()`/`activate()`. No new `routers/license.ts`, no re-registration. |
| `src/renderer/screens/activation/ActivationScreen.tsx` | Full-screen activation/trial/clock screen (device code + QR + paste/import) |
| `src/renderer/screens/settings/panels/LicensePanel.tsx` | License settings panel (status, transfer-to-new-device flow) |
| `src/main/services/updater.ts` | `electron-updater` wrapper: quiet check + 6h interval + snapshot-gated install + txn migration w/ rollback |
| `src/main/routers/updater.ts` | tRPC `updater` router: `check`/`status` |
| `src/renderer/screens/settings/panels/UpdatePanel.tsx` | Update settings panel (check, download progress, install-after-close suggestion) |
| `src/main/services/onboarding/sticker.ts` | Pure bwip-js Code128 sticker-sheet SVG generation |
| `src/main/services/onboarding/logs.ts` | electron-log file collection for "send logs to WhatsApp" |
| `src/main/routers/onboarding.ts` | tRPC `onboarding` router: `firstRunState`/`completeFirstRun`/`generateStickers`/`collectLogs`/`printGuide` |
| `src/renderer/screens/onboarding/FirstRunWizard.tsx` | 4-step first-run wizard (shop → opening drawer → top items → printer) |
| `src/renderer/screens/onboarding/HelpOverlay.tsx` | F1 contextual help-video overlay |
| `src/renderer/stores/printing.ts`, `license.ts`, `updater.ts`, `onboarding.ts` | Per-vertical Zustand slices |

---

### Task V4.1.1: Receipt render module — pure HTML builder + drawer-kick bytes

**Files:**
- Create: `src/main/services/printing/render.ts`
- Test: `tests/main/services/printing/render.test.ts`

**Interfaces:**
- Consumes (from Plan 0): `formatMoney(piastres: number, opts?: { currency?: boolean }): string` from `src/main/lib/money.ts`; `formatDateTime(tsMs: number): string` from `src/main/lib/time.ts`.
- Produces: `type ReceiptData = { shopName: string; shopPhone?: string; shopAddress?: string; invoiceNo: string; createdAt: number; lines: { name: string; qty: number; unitPrice: number; total: number }[]; subtotal: number; discount: number; total: number; paidCash: number; change: number; footer?: string }`; `type ReceiptLabels` + `RECEIPT_LABELS_AR` (the receipt's print-document labels in one typed constant); `renderReceiptHtml(data: ReceiptData, widthMm: 80 | 58, labels?: ReceiptLabels): string` (labels default to `RECEIPT_LABELS_AR`, injectable so the printing router can later feed `printing.*` i18n strings without touching the pure renderer); `DRAWER_KICK: Uint8Array` (the ESC `p` pulse sequence `1B 70 00 19 FA`).

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/services/printing/render.test.ts
import { it, expect } from 'vitest'
import { renderReceiptHtml, DRAWER_KICK, type ReceiptData } from '../../../../src/main/services/printing/render'

const data: ReceiptData = {
  shopName: 'محل الحاج سامي',
  shopPhone: '0100 123 4567',
  invoiceNo: 'INV-000123',
  createdAt: Date.UTC(2026, 5, 21, 12, 0),
  lines: [
    { name: 'شاي العروسة', qty: 2, unitPrice: 4000, total: 8000 },
    { name: 'رز الضحى', qty: 1, unitPrice: 13500, total: 13500 },
  ],
  subtotal: 21500,
  discount: 0,
  total: 21500,
  paidCash: 25000,
  change: 3500,
  footer: 'شكرًا لزيارتكم',
}

it('renders an RTL receipt with shop name, invoice no, lines and money formatted from قرش', () => {
  const html = renderReceiptHtml(data, 80)
  expect(html).toContain('dir="rtl"')
  expect(html).toContain('محل الحاج سامي')
  expect(html).toContain('INV-000123')
  expect(html).toContain('شاي العروسة')
  expect(html).toContain('215.00') // 21500 قرش subtotal
  expect(html).toContain('35.00')  // 3500 قرش change
  expect(html).toContain('شكرًا لزيارتكم')
})

it('sets the page width to the requested mm and 58mm is narrower than 80mm', () => {
  expect(renderReceiptHtml(data, 80)).toContain('80mm')
  expect(renderReceiptHtml(data, 58)).toContain('58mm')
})

it('omits the discount row when discount is zero and shows it when positive', () => {
  expect(renderReceiptHtml(data, 80)).not.toContain('الخصم')
  expect(renderReceiptHtml({ ...data, discount: 500 }, 80)).toContain('الخصم')
})

it('exposes the ESC p drawer-kick pulse', () => {
  expect(Array.from(DRAWER_KICK)).toEqual([0x1b, 0x70, 0x00, 0x19, 0xfa])
})
```

- [ ] **Step 2: Run it — expect FAIL** (module missing). Run: `npx vitest run tests/main/services/printing/render.test.ts` — Expected: FAIL with "Cannot find module .../printing/render".

- [ ] **Step 3: Write the minimal implementation**

```ts
// src/main/services/printing/render.ts
import { formatMoney } from '../../lib/money'
import { formatDateTime } from '../../lib/time'

export type ReceiptLine = { name: string; qty: number; unitPrice: number; total: number }
export type ReceiptData = {
  shopName: string
  shopPhone?: string
  shopAddress?: string
  invoiceNo: string
  createdAt: number
  lines: ReceiptLine[]
  subtotal: number
  discount: number
  total: number
  paidCash: number
  change: number
  footer?: string
}

// Receipt labels are print-document text (not interactive UI — this is a Main-side ESC/POS document,
// Arabic-only in v1). They live in ONE typed constant instead of scattered literals; renderReceiptHtml
// takes them as a param (default = this), so the printing router can feed i18n-sourced strings from the
// `printing.*` namespace later without touching the pure renderer.
export type ReceiptLabels = { discount: string; subtotal: string; total: string; paid: string; change: string }
export const RECEIPT_LABELS_AR: ReceiptLabels = {
  discount: 'الخصم', subtotal: 'المجموع', total: 'الإجمالي', paid: 'المدفوع', change: 'الباقي',
}

// ESC p m t1 t2 — standard cash-drawer pulse on pin 2
export const DRAWER_KICK = new Uint8Array([0x1b, 0x70, 0x00, 0x19, 0xfa])

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function lineRow(l: ReceiptLine): string {
  return `<tr><td class="n">${esc(l.name)}</td><td class="q">${l.qty}</td><td class="p">${formatMoney(l.unitPrice, { currency: false })}</td><td class="t">${formatMoney(l.total, { currency: false })}</td></tr>`
}

export function renderReceiptHtml(data: ReceiptData, widthMm: 80 | 58, labels: ReceiptLabels = RECEIPT_LABELS_AR): string {
  const discountRow = data.discount > 0
    ? `<div class="row"><span>${labels.discount}</span><span class="num">${formatMoney(data.discount)}</span></div>`
    : ''
  const footer = data.footer ? `<div class="footer">${esc(data.footer)}</div>` : ''
  const phone = data.shopPhone ? `<div class="sub">${esc(data.shopPhone)}</div>` : ''
  const address = data.shopAddress ? `<div class="sub">${esc(data.shopAddress)}</div>` : ''
  const fontPx = widthMm === 58 ? 11 : 13
  return `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8">
<style>
@page { size: ${widthMm}mm auto; margin: 0; }
* { box-sizing: border-box; }
body { width: ${widthMm}mm; margin: 0; padding: 4mm 3mm; font-family: "Cairo", system-ui, sans-serif; font-size: ${fontPx}px; color: #000; }
.shop { text-align: center; font-weight: 700; font-size: ${fontPx + 4}px; }
.sub { text-align: center; }
.meta { display: flex; justify-content: space-between; margin: 6px 0; border-top: 1px dashed #000; border-bottom: 1px dashed #000; padding: 4px 0; }
table { width: 100%; border-collapse: collapse; }
td { padding: 2px 0; vertical-align: top; }
td.q, td.p, td.t { text-align: left; font-family: "IBM Plex Sans Arabic", monospace; direction: ltr; }
.row { display: flex; justify-content: space-between; margin-top: 4px; }
.num { font-family: "IBM Plex Sans Arabic", monospace; direction: ltr; unicode-bidi: isolate; }
.total { font-weight: 800; font-size: ${fontPx + 6}px; border-top: 1px solid #000; padding-top: 4px; margin-top: 6px; }
.footer { text-align: center; margin-top: 8px; }
</style></head><body>
<div class="shop">${esc(data.shopName)}</div>${phone}${address}
<div class="meta"><span>${esc(data.invoiceNo)}</span><span class="num">${formatDateTime(data.createdAt)}</span></div>
<table><tbody>${data.lines.map(lineRow).join('')}</tbody></table>
<div class="row"><span>${labels.subtotal}</span><span class="num">${formatMoney(data.subtotal)}</span></div>${discountRow}
<div class="row total"><span>${labels.total}</span><span class="num">${formatMoney(data.total)}</span></div>
<div class="row"><span>${labels.paid}</span><span class="num">${formatMoney(data.paidCash)}</span></div>
<div class="row"><span>${labels.change}</span><span class="num">${formatMoney(data.change)}</span></div>${footer}
</body></html>`
}
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/services/printing/render.test.ts` — Expected: PASS (4 tests green).

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: thermal receipt html renderer with drawer-kick bytes"`

---

### Task V4.1.2: Print service — hidden-window raster + fallback + printer enumeration

**Files:**
- Create: `src/main/services/printing/print.ts`
- Test: `tests/main/services/printing/print.test.ts`

**Interfaces:**
- Consumes: `renderReceiptHtml`, `ReceiptData`, `DRAWER_KICK` (V4.1.1).
- Produces: `type PrinterConfig = { printerName?: string; widthMm: 80 | 58; drawerKick: boolean; netAddress?: string }`; `type PrintResult = { ok: boolean; via: 'primary' | 'fallback' | 'none' }`; `type PrintDeps = { posPrint: (html: string, opts: { printerName?: string; widthMm: number }) => Promise<void>; rasterPrint: (html: string, opts: { netAddress?: string; printerName?: string; drawerKick?: Uint8Array }) => Promise<void>; listPrinters: () => Promise<string[]> }`; `printReceipt(data: ReceiptData, cfg: PrinterConfig, deps: PrintDeps): Promise<PrintResult>` (tries primary, on throw tries fallback, on second throw returns `{ ok: false, via: 'none' }` — never rejects); `getPrinters(deps: Pick<PrintDeps, 'listPrinters'>): Promise<string[]>`.

The service takes its Electron/printer side effects as injected `deps` so it is unit-testable; the real `deps` (built from `electron-pos-printer`, `node-thermal-printer`, and a hidden `BrowserWindow`) are constructed in the router (V4.1.3).

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/services/printing/print.test.ts
import { it, expect, vi } from 'vitest'
import { printReceipt, getPrinters, type PrinterConfig, type PrintDeps } from '../../../../src/main/services/printing/print'
import type { ReceiptData } from '../../../../src/main/services/printing/render'

const data: ReceiptData = {
  shopName: 'محل', invoiceNo: 'INV-000001', createdAt: 0,
  lines: [{ name: 'صنف', qty: 1, unitPrice: 1000, total: 1000 }],
  subtotal: 1000, discount: 0, total: 1000, paidCash: 1000, change: 0,
}
const cfg: PrinterConfig = { widthMm: 80, drawerKick: false }

function deps(over: Partial<PrintDeps> = {}): PrintDeps {
  return {
    posPrint: vi.fn().mockResolvedValue(undefined),
    rasterPrint: vi.fn().mockResolvedValue(undefined),
    listPrinters: vi.fn().mockResolvedValue(['Xprinter 80mm', 'PDF']),
    ...over,
  }
}

it('prints via the primary path when it succeeds', async () => {
  const d = deps()
  const r = await printReceipt(data, cfg, d)
  expect(r).toEqual({ ok: true, via: 'primary' })
  expect(d.posPrint).toHaveBeenCalledOnce()
  expect(d.rasterPrint).not.toHaveBeenCalled()
})

it('falls back to raster when the primary path throws', async () => {
  const d = deps({ posPrint: vi.fn().mockRejectedValue(new Error('no printer')) })
  const r = await printReceipt(data, cfg, d)
  expect(r).toEqual({ ok: true, via: 'fallback' })
  expect(d.rasterPrint).toHaveBeenCalledOnce()
})

it('returns ok:false without throwing when both paths fail', async () => {
  const d = deps({
    posPrint: vi.fn().mockRejectedValue(new Error('a')),
    rasterPrint: vi.fn().mockRejectedValue(new Error('b')),
  })
  const r = await printReceipt(data, cfg, d)
  expect(r).toEqual({ ok: false, via: 'none' })
})

it('passes the drawer-kick bytes to the fallback when drawerKick is enabled', async () => {
  const raster = vi.fn().mockResolvedValue(undefined)
  const d = deps({ posPrint: vi.fn().mockRejectedValue(new Error('x')), rasterPrint: raster })
  await printReceipt(data, { ...cfg, drawerKick: true }, d)
  expect(raster.mock.calls[0][1].drawerKick).toBeInstanceOf(Uint8Array)
})

it('lists printers through the injected dependency', async () => {
  expect(await getPrinters(deps())).toEqual(['Xprinter 80mm', 'PDF'])
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/services/printing/print.test.ts` — Expected: FAIL with "Cannot find module .../printing/print".

- [ ] **Step 3: Write the minimal implementation**

```ts
// src/main/services/printing/print.ts
import { renderReceiptHtml, DRAWER_KICK, type ReceiptData } from './render'

export type PrinterConfig = { printerName?: string; widthMm: 80 | 58; drawerKick: boolean; netAddress?: string }
export type PrintResult = { ok: boolean; via: 'primary' | 'fallback' | 'none' }
export type PrintDeps = {
  posPrint: (html: string, opts: { printerName?: string; widthMm: number }) => Promise<void>
  rasterPrint: (html: string, opts: { netAddress?: string; printerName?: string; drawerKick?: Uint8Array }) => Promise<void>
  listPrinters: () => Promise<string[]>
}

export async function printReceipt(data: ReceiptData, cfg: PrinterConfig, deps: PrintDeps): Promise<PrintResult> {
  const html = renderReceiptHtml(data, cfg.widthMm)
  try {
    await deps.posPrint(html, { printerName: cfg.printerName, widthMm: cfg.widthMm })
    return { ok: true, via: 'primary' }
  } catch {
    try {
      await deps.rasterPrint(html, {
        netAddress: cfg.netAddress,
        printerName: cfg.printerName,
        drawerKick: cfg.drawerKick ? DRAWER_KICK : undefined,
      })
      return { ok: true, via: 'fallback' }
    } catch {
      return { ok: false, via: 'none' }
    }
  }
}

export async function getPrinters(deps: Pick<PrintDeps, 'listPrinters'>): Promise<string[]> {
  return deps.listPrinters()
}
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/services/printing/print.test.ts` — Expected: PASS (5 tests green).

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: print service with primary path, raster fallback, non-blocking failure"`

---

### Task V4.1.3: `printing` router + real Electron deps + i18n keys

**Files:**
- Create: `src/main/routers/printing.ts`
- Modify: `src/main/trpc/router.ts` (append `printing` to the barrel), `src/renderer/i18n/ar.ts` (append the `printing.*` namespace)
- Test: `tests/main/routers/printing.test.ts`

**Interfaces:**
- Consumes (Plan 0): `router`, `publicProcedure`, `protectedProcedure` from `src/main/trpc/trpc.ts`; `appError` from `src/main/trpc/errors.ts`; `Ctx = { db, token }`; `createCaller(ctx)`; the `settings`/`invoices`/`invoiceLines`/`items`/`variants` Drizzle tables from `src/main/db/schema.ts`; `openDb`/`runMigrations`; `seed`. Consumes `printReceipt`, `getPrinters`, `PrinterConfig`, `PrintDeps` (V4.1.2); `ReceiptData` (V4.1.1).
- **Frozen settings-storage shape (Fix).** `printing.readShop` reads the shop through the frozen settings shape (Plan 0 Cross-Plan Seam Contract — "Settings storage"): `settings['shop'] = JSON.stringify({ name, phone?, address?, taxId?, commercialReg? })`, written by `settings.setShop`. The router parses that EXACT shape via the same shared accessor the first-run wizard uses — it does NOT assume an unspecified shape. (Only `name`/`phone`/`address` are surfaced on the receipt; `taxId`/`commercialReg` are read-through-tolerant, not required.)
- Produces: `printingRouter` registered as `appRouter.printing` with `printReceipt({ invoiceId: number }) → { result: PrintResult }` (**public** — see the router comment; selling is public so reprint must be too), `testPage() → { result: PrintResult }` (protected), `getPrinters() → { printers: string[] }` (protected); `buildPrintDeps(): PrintDeps` (constructs the real `electron-pos-printer` + `node-thermal-printer` + hidden-`BrowserWindow` deps); `makePrintingRouter(deps: PrintDeps)` (factory so tests inject fake deps).

The hidden-`BrowserWindow` raster path satisfies the single-window architecture: a transient offscreen window is created for rasterization and destroyed after.

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/routers/printing.test.ts
import { it, expect, beforeEach, vi } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { makePrintingRouter } from '../../../src/main/routers/printing'
import { router } from '../../../src/main/trpc/router'
import { settings, invoices, invoiceLines } from '../../../src/main/db/schema'
import type { PrintDeps } from '../../../src/main/services/printing/print'

let db: ReturnType<typeof openDb>
beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db)
  db.insert(settings).values({ key: 'shop', value: JSON.stringify({ name: 'محل الحاج سامي', phone: '0100' }) })
    .onConflictDoUpdate({ target: settings.key, set: { value: JSON.stringify({ name: 'محل الحاج سامي', phone: '0100' }) } }).run()
  db.insert(settings).values({ key: 'printer', value: JSON.stringify({ widthMm: 80, drawerKick: false }) })
    .onConflictDoUpdate({ target: settings.key, set: { value: JSON.stringify({ widthMm: 80, drawerKick: false }) } }).run()
  db.insert(invoices).values({ branchId: 1, no: 123, kind: 'sale', subtotal: 21500, total: 21500, paidCash: 25000, onCredit: 0, createdAt: 0 }).run()
  db.insert(invoiceLines).values({ invoiceId: 1, description: 'شاي', qty: 2, unitPrice: 4000, unitCost: 0, total: 8000 }).run()
})

function deps(over: Partial<PrintDeps> = {}): PrintDeps {
  return {
    posPrint: vi.fn().mockResolvedValue(undefined),
    rasterPrint: vi.fn().mockResolvedValue(undefined),
    listPrinters: vi.fn().mockResolvedValue(['Xprinter 80mm']),
    ...over,
  }
}
const caller = (d: PrintDeps) => router({ printing: makePrintingRouter(d) }).createCaller({ db, token: null })

it('prints an existing invoice via the primary path', async () => {
  const d = deps()
  const out = await caller(d).printing.printReceipt({ invoiceId: 1 })
  expect(out.result).toEqual({ ok: true, via: 'primary' })
  expect((d.posPrint as any).mock.calls[0][0]).toContain('INV-000123') // formatted invoice no
})

it('reports a non-blocking failure (ok:false) instead of throwing when both paths fail', async () => {
  const d = deps({ posPrint: vi.fn().mockRejectedValue(new Error('a')), rasterPrint: vi.fn().mockRejectedValue(new Error('b')) })
  const out = await caller(d).printing.printReceipt({ invoiceId: 1 })
  expect(out.result.ok).toBe(false)
})

it('throws NOT_FOUND for a missing invoice', async () => {
  await expect(caller(deps()).printing.printReceipt({ invoiceId: 999 })).rejects.toThrow()
})

it('prints a test page and lists printers', async () => {
  const d = deps()
  expect((await caller(d).printing.testPage()).result.ok).toBe(true)
  expect((await caller(d).printing.getPrinters()).printers).toEqual(['Xprinter 80mm'])
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/routers/printing.test.ts` — Expected: FAIL with "Cannot find module .../routers/printing".

- [ ] **Step 3: Write the minimal implementation**

```ts
// src/main/routers/printing.ts
import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { router, publicProcedure, protectedProcedure } from '../trpc/trpc'
import { appError } from '../trpc/errors'
import { settings, invoices, invoiceLines, items, variants } from '../db/schema'
import { printReceipt, getPrinters as listVia, type PrintDeps, type PrinterConfig } from '../services/printing/print'
import type { ReceiptData } from '../services/printing/render'

function readShop(db: any): { name: string; phone?: string; address?: string } {
  const row = db.select().from(settings).where(eq(settings.key, 'shop')).get()
  const v = row ? JSON.parse(row.value) : {}
  return { name: v.name ?? '', phone: v.phone, address: v.address }
}

function readPrinterCfg(db: any): PrinterConfig {
  const row = db.select().from(settings).where(eq(settings.key, 'printer')).get()
  const v = row ? JSON.parse(row.value) : {}
  return { printerName: v.printerName, widthMm: v.widthMm === 58 ? 58 : 80, drawerKick: !!v.drawerKick, netAddress: v.netAddress }
}

// Resolve the printed line name. Post-Plan-3 `saveSale` stores itemId/variantId and STRIPS the
// display `description` for catalog lines, so a naive `description ?? '#'+itemId` prints "#3" — fall
// back through the catalog (variant → its parent item + size/color → item name) before the free note.
function resolveLineName(db: any, l: any): string {
  if (l.variantId) {
    const v = db.select().from(variants).where(eq(variants.id, l.variantId)).get()
    const it = v ? db.select().from(items).where(eq(items.id, v.itemId)).get() : null
    const bits = [it?.name, v?.size, v?.color].filter(Boolean)
    if (bits.length) return bits.join(' ')
  }
  if (l.itemId) {
    const it = db.select().from(items).where(eq(items.id, l.itemId)).get()
    if (it?.name) return it.name
  }
  return l.description ?? `#${l.itemId ?? l.variantId ?? ''}`
}

function invoiceToReceipt(db: any, invoiceId: number): ReceiptData {
  const inv = db.select().from(invoices).where(eq(invoices.id, invoiceId)).get()
  if (!inv) throw appError('NOT_FOUND', 'printing.invoiceNotFound')
  const lines = db.select().from(invoiceLines).where(eq(invoiceLines.invoiceId, invoiceId)).all()
  const shop = readShop(db)
  const change = inv.paidCash - inv.total
  const prefix = inv.kind === 'return' ? 'RET' : 'INV'
  return {
    shopName: shop.name, shopPhone: shop.phone, shopAddress: shop.address,
    invoiceNo: `${prefix}-${String(inv.no).padStart(6, '0')}`,
    createdAt: inv.createdAt,
    lines: lines.map((l: any) => ({ name: resolveLineName(db, l), qty: l.qty, unitPrice: l.unitPrice, total: l.total })),
    subtotal: inv.subtotal, discount: inv.discountValue ?? 0, total: inv.total,
    paidCash: inv.paidCash, change: change > 0 ? change : 0,
  }
}

const TEST_RECEIPT: ReceiptData = {
  shopName: 'يومية', invoiceNo: 'TEST-000000', createdAt: 0,
  lines: [{ name: 'صفحة فحص', qty: 1, unitPrice: 12345, total: 12345 }],
  subtotal: 12345, discount: 0, total: 12345, paidCash: 12345, change: 0,
  footer: 'الطابعة جاهزة',
}

export function makePrintingRouter(deps: PrintDeps) {
  return router({
    // PUBLIC: selling is public (sell-anytime), so a cashier in sales-only mode must be able to
    // print/reprint a receipt without unlocking the books. It only reads an existing invoice +
    // shop name + printer config — the same receipt the customer already holds; no books data leaks.
    printReceipt: publicProcedure.input(z.object({ invoiceId: z.number().int().positive() }))
      .mutation(async ({ ctx, input }) => {
        const data = invoiceToReceipt(ctx.db, input.invoiceId)
        return { result: await printReceipt(data, readPrinterCfg(ctx.db), deps) }
      }),
    // testPage/getPrinters stay protected — they live only in the (books-gated) Settings screen.
    testPage: protectedProcedure.mutation(async ({ ctx }) => {
      const shop = readShop(ctx.db)
      const data = { ...TEST_RECEIPT, shopName: shop.name || TEST_RECEIPT.shopName }
      return { result: await printReceipt(data, readPrinterCfg(ctx.db), deps) }
    }),
    getPrinters: protectedProcedure.query(async () => ({ printers: await listVia(deps) })),
  })
}

export function buildPrintDeps(): PrintDeps {
  return {
    async posPrint(html, opts) {
      const { PosPrinter } = await import('electron-pos-printer')
      await PosPrinter.print(
        [{ type: 'text', value: html }],
        { printerName: opts.printerName, width: `${opts.widthMm}mm`, silent: true, preview: false } as any,
      )
    },
    async rasterPrint(html, opts) {
      const { BrowserWindow } = await import('electron')
      const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true, sandbox: true, contextIsolation: true } })
      try {
        await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html))
        const png = await win.webContents.capturePage()
        const { printer: ThermalPrinter, types } = await import('node-thermal-printer')
        const p = new ThermalPrinter({
          type: types.EPSON,
          interface: opts.netAddress ? `tcp://${opts.netAddress}` : `printer:${opts.printerName ?? ''}`,
        })
        await p.printImageBuffer(png.toPNG())
        if (opts.drawerKick) p.raw(Buffer.from(opts.drawerKick))
        p.cut()
        await p.execute()
      } finally {
        win.destroy()
      }
    },
    async listPrinters() {
      const { BrowserWindow } = await import('electron')
      const wins = BrowserWindow.getAllWindows()
      const target = wins[0] ?? new BrowserWindow({ show: false })
      const list = await target.webContents.getPrintersAsync()
      return list.map((p) => p.name)
    },
  }
}

export const printingRouter = makePrintingRouter(buildPrintDeps())
```

Append to the barrel in `src/main/trpc/router.ts` (append-only — add the import and the one key, do not rewrite existing entries):

```ts
import { printingRouter } from '../routers/printing'
// inside appRouter = router({ ...existing, printing: printingRouter })
```

Append to `src/renderer/i18n/ar.ts` (append-only — add the `printing` namespace object beside the existing ones):

```ts
printing: {
  title: 'الطابعة',
  width80: 'إيصال 80 مم',
  width58: 'إيصال 58 مم',
  drawerKick: 'افتح الدرج بعد الطباعة',
  testPage: 'طباعة تجريبية',
  testOk: 'الطابعة جاهزة',
  failed: 'الطابعة مش مستجيبة — الفاتورة محفوظة، جرّب تاني',
  invoiceNotFound: 'الفاتورة مش موجودة',
  choosePrinter: 'اختر الطابعة',
  saved: 'اتسجلت إعدادات الطابعة',
},
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/routers/printing.test.ts && npx tsc -p tsconfig.node.json --noEmit && npx tsc -p tsconfig.web.json --noEmit` — Expected: PASS (4 tests green) and a clean typecheck (the new `printing.*` keys resolve).

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: printing router with invoice receipt, test page, printer list"`

---

### Task V4.1.4: PrinterPanel settings UI + register append-only

**Files:**
- Create: `src/renderer/screens/settings/panels/PrinterPanel.tsx`, `src/renderer/stores/printing.ts`
- Modify: `src/renderer/app/settings/index.ts` (append a side-effect `import '../../screens/settings/panels/PrinterPanel'` so the panel's own module-scope `registerSettingsPanel` runs — the `BackupPanel` pattern; do NOT edit `registry.ts`, which holds no registration calls)
- Test: `tests/renderer/screens/settings/PrinterPanel.test.tsx`

**Interfaces:**
- Consumes (Plan 0): `registerSettingsPanel(panel)` + `settingsPanels` from `src/renderer/app/settings/registry.ts`; `t(key)` from `src/renderer/i18n`; `Button`, `Input`, `Toast` from `src/renderer/components`; the renderer tRPC client (`trpc.printing.*`). Consumes the `printing.*` i18n keys (V4.1.3).
- Produces: `PrinterPanel` React component (width radio 80/58, drawer-kick toggle, printer `<select>`, "طباعة تجريبية" button that calls `trpc.printing.testPage` and shows a success or failure `Toast`).

- [ ] **Step 1: Write the failing test**

```tsx
// @vitest-environment jsdom
// tests/renderer/screens/settings/PrinterPanel.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

vi.mock('../../../../src/renderer/lib/trpc', () => ({
  trpc: {
    printing: {
      getPrinters: { useQuery: () => ({ data: { printers: ['Xprinter 80mm'] } }) },
      testPage: { useMutation: () => ({ mutateAsync: vi.fn().mockResolvedValue({ result: { ok: true, via: 'primary' } }) }) },
    },
  },
}))

import { PrinterPanel } from '../../../../src/renderer/screens/settings/panels/PrinterPanel'

it('renders the printer panel with the test-page button and width options', () => {
  render(<PrinterPanel />)
  expect(screen.getByText('طباعة تجريبية')).toBeTruthy()
  expect(screen.getByText('إيصال 80 مم')).toBeTruthy()
  expect(screen.getByText('إيصال 58 مم')).toBeTruthy()
})

it('shows a success toast after a successful test print', async () => {
  render(<PrinterPanel />)
  fireEvent.click(screen.getByText('طباعة تجريبية'))
  await waitFor(() => expect(screen.getByText('الطابعة جاهزة')).toBeTruthy())
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/renderer/screens/settings/PrinterPanel.test.tsx` — Expected: FAIL with "Cannot find module .../panels/PrinterPanel".

- [ ] **Step 3: Write the minimal implementation**

```ts
// src/renderer/stores/printing.ts
import { create } from 'zustand'

type PrinterSettings = { widthMm: 80 | 58; drawerKick: boolean; printerName?: string }
type PrintingState = {
  settings: PrinterSettings
  setWidth: (w: 80 | 58) => void
  setDrawerKick: (v: boolean) => void
  setPrinter: (name: string) => void
}

export const usePrintingStore = create<PrintingState>((set) => ({
  settings: { widthMm: 80, drawerKick: false },
  setWidth: (widthMm) => set((s) => ({ settings: { ...s.settings, widthMm } })),
  setDrawerKick: (drawerKick) => set((s) => ({ settings: { ...s.settings, drawerKick } })),
  setPrinter: (printerName) => set((s) => ({ settings: { ...s.settings, printerName } })),
}))
```

```tsx
// src/renderer/screens/settings/panels/PrinterPanel.tsx
import { useState } from 'react'
import { t } from '../../../i18n'
import { Button, Toast } from '../../../components'
import { trpc } from '../../../lib/trpc'
import { usePrintingStore } from '../../../stores/printing'

export function PrinterPanel() {
  const { settings, setWidth, setDrawerKick, setPrinter } = usePrintingStore()
  const printers = trpc.printing.getPrinters.useQuery()
  const testPage = trpc.printing.testPage.useMutation()
  const [toast, setToast] = useState<{ tone: 'success' | 'danger'; msg: string } | null>(null)

  async function runTest() {
    const out = await testPage.mutateAsync()
    setToast(out.result.ok
      ? { tone: 'success', msg: t('printing.testOk') }
      : { tone: 'danger', msg: t('printing.failed') })
  }

  return (
    <section>
      <h2>{t('printing.title')}</h2>
      <fieldset>
        <label>
          <input type="radio" name="width" checked={settings.widthMm === 80} onChange={() => setWidth(80)} />
          {t('printing.width80')}
        </label>
        <label>
          <input type="radio" name="width" checked={settings.widthMm === 58} onChange={() => setWidth(58)} />
          {t('printing.width58')}
        </label>
      </fieldset>
      <label>
        <input type="checkbox" checked={settings.drawerKick} onChange={(e) => setDrawerKick(e.target.checked)} />
        {t('printing.drawerKick')}
      </label>
      <label>
        {t('printing.choosePrinter')}
        <select value={settings.printerName ?? ''} onChange={(e) => setPrinter(e.target.value)}>
          {(printers.data?.printers ?? []).map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </label>
      <Button variant="secondary" onClick={runTest}>{t('printing.testPage')}</Button>
      {toast && <Toast tone={toast.tone} title={toast.msg} onClose={() => setToast(null)} />}
    </section>
  )
}
```

Register the panel the way every other panel does — a module-scope call at the BOTTOM of `PrinterPanel.tsx` (the `SettingsPanel` shape is `{ key, titleKey, Component }` — note `titleKey` and capital `Component`, NOT `labelKey`/`component`), with `registerSettingsPanel` imported into the panel file:

```ts
// at the top of PrinterPanel.tsx, alongside the other imports:
import { registerSettingsPanel } from '../../../app/settings/registry'
// at the bottom of PrinterPanel.tsx, after the component:
registerSettingsPanel({ key: 'printer', titleKey: 'printing.title', Component: PrinterPanel })
```

Then append ONE side-effect import to `src/renderer/app/settings/index.ts` (append-only — this is what actually runs the registration; editing `registry.ts` would not, and would create a registry→panel cycle):

```ts
import '../../screens/settings/panels/PrinterPanel'
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/renderer/screens/settings/PrinterPanel.test.tsx` — Expected: PASS (2 tests green).

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: printer settings panel with width, drawer kick, test page"`

---

### Task V4.2.1: Design pass — activation / trial / clock screen (UNDRAWN — do this FIRST)

**Files:**
- Create: `docs/superpowers/plans/contracts/design-activation.md` (the agreed visual spec for the activation/trial/clock screen, gated by `docs/DESIGN.md` + the `impeccable` skill)
- Test: (design-review gate, no automated test)

**Interfaces:**
- Consumes: the adherence rules in `docs/DESIGN.md` + `.impeccable/design.json` (the legacy `design/SKILL.md` was removed 2026-06-28); the tokens and components from Plan 0 (`Button`, `Input`, `Badge`, `EmptyState`); the brand wordmark chip variant.
- Produces: a written, adherence-passing visual spec the implementer (V4.2.4) builds against — covering three states: (a) trial countdown, (b) activation (device code + QR + paste/import), (c) clock-rollback notice. Read-only enforcement reuses the existing sale-only lock visual and needs no new design.

- [ ] **Step 1: Load the design skill and the adherence rules.** Run the `frontend-design:frontend-design` (and/or `impeccable`) skill and read `docs/DESIGN.md` + its machine-readable sidecar `.impeccable/design.json` (these replaced the removed `design/SKILL.md` + `design/_adherence.oxlintrc.json` on 2026-06-28); cross-check token names against `src/renderer/styles/tokens/`. Note the hard rules: semantic tokens only, the three colour meanings, icons always paired with an Arabic label, no gradients/blur/bounce, one-sentence + one-CTA empty states, radii never pill-shaped on containers, money in Latin tabular figures.

- [ ] **Step 2: Draft the three-state spec.** Write `docs/superpowers/plans/contracts/design-activation.md` describing, for each state, the layout (single centered card on `--surface-brand` like the lock screen; chip wordmark at top), the copy (Egyptian colloquial, blame-free), the components used, and the exact tokens. Required content per state:
  - **Trial countdown:** a calm card, brand wordmark chip, headline `"تجربتك لسه شغالة"`, a day-count line via a `Badge` (tone `brand` while >5 days, `warn` at ≤5, `danger` on the last day), one primary CTA `"فعّل البرنامج"` opening the activation state. No alarm styling.
  - **Activation:** the device code shown LTR in `--font-number` inside a bordered field, a QR rendered as a `data:` image (CSP-safe — generated locally, no remote), a WhatsApp CTA `"ابعت الكود على واتساب"`, and a paste/import area (`Input` for a license string + a "استورد ملف" button). Below: a `"فعّل"` primary button. On verify failure show a blame-free inline callout, not an alarm.
  - **Clock-rollback:** a single-sentence notice `"ساعة الجهاز اترجعت — صحّح التاريخ والوقت وافتح تاني"`, no CTA except a re-check button; app otherwise blocked.

- [ ] **Step 3: Self-check against adherence.** Confirm the spec uses only semantic tokens, pairs every icon with an Arabic label, keeps the three colour meanings, and has no gradients/blur/bounce. Record the pass in the doc's header.

- [ ] **Step 4: Commit**: `git add -A && git commit -m "docs: activation/trial/clock screen visual spec"`

---

### Task V4.2.2: License fingerprint + Ed25519 verify (pure, <50ms, no network)

**Files:**
- Create: `src/main/services/license/fingerprint.ts`, `src/main/services/license/verify.ts`
- Test: `tests/main/services/license/verify.test.ts`

**Interfaces:**
- Produces:
  - `fingerprint.ts`: `type FingerprintDeps = { machineId: () => string; macAddresses: () => string[]; volumeSerial: () => string }`; `deriveFingerprint(deps: FingerprintDeps): string` (sha256 hex of `machineId`, or — when `machineId` is empty/throws — a sha256 of the joined MAC list + volume serial fallback; deterministic).
  - `verify.ts`: `type LicensePayload = { fingerprint: string; expiresAt: number | null; licenseId: string; issuedAt: number }`; `type SignedLicense = { payload: LicensePayload; signatureB64: string }`; `type VerifyResult = { valid: true; payload: LicensePayload } | { valid: false; reason: 'signature' | 'fingerprint' | 'expired' | 'malformed' }`; `verifyLicense(signed: SignedLicense, currentFingerprint: string, verifyKeyPem: string, nowMs: number): VerifyResult` (Ed25519 verify of the canonical JSON of `payload` against `signatureB64` using Node `crypto.verify`; then node-lock match; then expiry; pure, synchronous, no I/O).

- [ ] **Step 1: Write the failing test** (generates a real Ed25519 keypair in-test so verify is exercised end-to-end)

```ts
// tests/main/services/license/verify.test.ts
import { it, expect } from 'vitest'
import { generateKeyPairSync, sign } from 'crypto'
import { deriveFingerprint } from '../../../../src/main/services/license/fingerprint'
import { verifyLicense, type LicensePayload, type SignedLicense } from '../../../../src/main/services/license/verify'

const { publicKey, privateKey } = generateKeyPairSync('ed25519')
const verifyKeyPem = publicKey.export({ type: 'spki', format: 'pem' }) as string

function signLicense(payload: LicensePayload): SignedLicense {
  // canonical JSON: keys serialized in a fixed order matching the verifier
  const canon = JSON.stringify({
    fingerprint: payload.fingerprint, expiresAt: payload.expiresAt,
    licenseId: payload.licenseId, issuedAt: payload.issuedAt,
  })
  const signatureB64 = sign(null, Buffer.from(canon), privateKey).toString('base64')
  return { payload, signatureB64 }
}

const fp = 'abc123'
const base: LicensePayload = { fingerprint: fp, expiresAt: null, licenseId: 'LIC-1', issuedAt: 0 }

it('derives a deterministic fingerprint from machine id', () => {
  const deps = { machineId: () => 'MID-1', macAddresses: () => ['aa'], volumeSerial: () => 'VOL' }
  expect(deriveFingerprint(deps)).toBe(deriveFingerprint(deps))
  expect(deriveFingerprint(deps)).toHaveLength(64) // sha256 hex
})

it('falls back to mac+volume when machine id is empty', () => {
  const a = deriveFingerprint({ machineId: () => '', macAddresses: () => ['aa', 'bb'], volumeSerial: () => 'V' })
  const b = deriveFingerprint({ machineId: () => '', macAddresses: () => ['aa', 'bb'], volumeSerial: () => 'V' })
  expect(a).toBe(b)
  expect(a).toHaveLength(64)
})

it('accepts a correctly signed, node-locked, unexpired license', () => {
  const r = verifyLicense(signLicense(base), fp, verifyKeyPem, 1000)
  expect(r.valid).toBe(true)
})

it('rejects a tampered payload (signature mismatch)', () => {
  const signed = signLicense(base)
  const tampered = { ...signed, payload: { ...signed.payload, licenseId: 'LIC-EVIL' } }
  const r = verifyLicense(tampered, fp, verifyKeyPem, 1000)
  expect(r).toEqual({ valid: false, reason: 'signature' })
})

it('rejects a license bound to a different device', () => {
  const r = verifyLicense(signLicense(base), 'OTHER-FP', verifyKeyPem, 1000)
  expect(r).toEqual({ valid: false, reason: 'fingerprint' })
})

it('rejects an expired license', () => {
  const r = verifyLicense(signLicense({ ...base, expiresAt: 500 }), fp, verifyKeyPem, 1000)
  expect(r).toEqual({ valid: false, reason: 'expired' })
})

it('verifies a license in well under 50ms', () => {
  const signed = signLicense(base)
  const start = performance.now()
  for (let i = 0; i < 20; i++) verifyLicense(signed, fp, verifyKeyPem, 1000)
  expect((performance.now() - start) / 20).toBeLessThan(50)
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/services/license/verify.test.ts` — Expected: FAIL with "Cannot find module .../license/fingerprint".

- [ ] **Step 3: Write the minimal implementation**

```ts
// src/main/services/license/fingerprint.ts
import { createHash } from 'crypto'

export type FingerprintDeps = {
  machineId: () => string
  macAddresses: () => string[]
  volumeSerial: () => string
}

export function deriveFingerprint(deps: FingerprintDeps): string {
  let mid = ''
  try { mid = deps.machineId() } catch { mid = '' }
  const material = mid && mid.length > 0
    ? `mid:${mid}`
    : `fallback:${deps.macAddresses().join(',')}:${deps.volumeSerial()}`
  return createHash('sha256').update(material).digest('hex')
}
```

```ts
// src/main/services/license/verify.ts
import { verify as edVerify, createPublicKey } from 'crypto'

export type LicensePayload = { fingerprint: string; expiresAt: number | null; licenseId: string; issuedAt: number }
export type SignedLicense = { payload: LicensePayload; signatureB64: string }
export type VerifyResult =
  | { valid: true; payload: LicensePayload }
  | { valid: false; reason: 'signature' | 'fingerprint' | 'expired' | 'malformed' }

function canonical(p: LicensePayload): string {
  // fixed key order so signer and verifier hash identical bytes
  return JSON.stringify({ fingerprint: p.fingerprint, expiresAt: p.expiresAt, licenseId: p.licenseId, issuedAt: p.issuedAt })
}

export function verifyLicense(signed: SignedLicense, currentFingerprint: string, verifyKeyPem: string, nowMs: number): VerifyResult {
  const p = signed?.payload
  if (!p || typeof p.fingerprint !== 'string' || typeof p.licenseId !== 'string' || typeof p.issuedAt !== 'number') {
    return { valid: false, reason: 'malformed' }
  }
  let ok = false
  try {
    const key = createPublicKey(verifyKeyPem)
    ok = edVerify(null, Buffer.from(canonical(p)), key, Buffer.from(signed.signatureB64, 'base64'))
  } catch {
    ok = false
  }
  if (!ok) return { valid: false, reason: 'signature' }
  if (p.fingerprint !== currentFingerprint) return { valid: false, reason: 'fingerprint' }
  if (p.expiresAt !== null && p.expiresAt < nowMs) return { valid: false, reason: 'expired' }
  return { valid: true, payload: p }
}
```

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/services/license/verify.test.ts` — Expected: PASS (7 tests green, including the <50ms check).

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: device fingerprint and ed25519 license verification"`

---

### Task V4.2.3: License store (safeStorage) + EXTEND Plan 1's `licenseRouter` in place (status/deviceCode/activate)

**Files:**
- Create: `src/main/services/license/store.ts`
- Modify: `src/main/services/license/index.ts` (Plan 1 owns this file. **Reality check:** it is NOT a `makeLicenseRouter(deps)` factory — it is a plain `export const licenseRouter = router({ trialState })`, with a module-level `SIGNED` store swapped for tests via `__setSignedStore`, and `now`/`TRIAL_DAYS` are NOT injectable (imported / hardcoded). Plan 4 EXTENDS the existing const router in place — appends `status()`/`deviceCode()`/`activate()` to the SAME `router({...})` — and injects the new license-verify deps via a NEW module-level setter `__setLicenseDeps(...)` that mirrors the existing `__setSignedStore`. There is no `LicenseDeps` type to widen.) **Do NOT create `src/main/routers/license.ts`. Do NOT touch the barrel — Plan 1 already registered `license` once (it imports the const, not a factory).** `src/renderer/i18n/ar.ts` (MERGE into the existing `license:` block — see below).
- Test: `tests/main/services/license/store.test.ts`, `tests/main/services/license/router.test.ts`

**Boundary / ownership (read-only enforcement):** The read-only-mode ENFORCEMENT test — that selling stops while viewing/reports/export/backup stay open once the trial expires — belongs to **Plan 1 V1.5** (the trial seam that authors `trialState()`/`TrialState` and wires `useAppStore.readOnly`). Plan 4 verifies only the license **status()/activation transitions** (trial → active on a valid file; trial → readonly when the trial is over and no license is stored). This split is explicit so neither plan duplicates the other's coverage.

**Interfaces:**
- Consumes (Plan 0): `router`, `publicProcedure` from `src/main/trpc/trpc.ts` (the primitives base — sub-routers import from there, not the barrel); `z` from `zod`; `appError`; `Ctx`; `appMeta` table from schema; `now` from `src/main/lib/time.ts`. Consumes `deriveFingerprint`/`FingerprintDeps` (V4.2.2) and `verifyLicense`/`SignedLicense` (V4.2.2).
- Consumes (Plan 1, frozen seam — `src/main/services/license/index.ts`): the EXISTING `licenseRouter` **const** (a plain `router({ trialState })` — **no** `makeLicenseRouter` factory, **no** `LicenseDeps` type; the signed-store is the module-level `SIGNED` swapped by `__setSignedStore(store)`, and `now`/`TRIAL_DAYS` are non-injectable), registered once on the barrel; the pure helper `trialState(db, nowMs, signedStore) → TrialState` from `./trial` with `TrialState = { firstRunAt: number; daysLeft: number; expired: boolean; clockRolledBack: boolean; readOnly: boolean }` (Plan 1's SUPERSET shape — Plan 4 keeps it verbatim, does not narrow it); `recordFirstRun`; `firstRunAt = max(db, signedStore)` (the signedStore-backed first-run that makes `useAppStore.readOnly` work). Plan 4 does NOT run a parallel `computeTrial` — `status()` calls the SAME `trialState(ctx.db, now(), SIGNED)`.
- Produces:
  - `store.ts`: `type LicenseStore = { read: () => SignedLicense | null; write: (l: SignedLicense) => void; clear: () => void }`; `makeMemoryStore(): LicenseStore` (test impl); `makeSafeStorageStore(filePath: string): LicenseStore` (encrypts via `safeStorage.encryptString`/`decryptString`, persists to disk).
  - extension of `index.ts`: Plan 4 adds `type LicenseVerifyDeps = { store: LicenseStore; fingerprint: () => string; verifyKeyPem: string }`, a module-level holder, and a NEW setter `__setLicenseDeps(deps)` (mirrors `__setSignedStore`; production wires it once at app startup) — there is no factory param to widen. It adds `type LicenseStatus = { activated: boolean; mode: 'active' | 'trial' | 'readonly'; fingerprint: string; expiresAt: number | null }` and appends to the SAME const router: `status() → LicenseStatus` (public), `deviceCode() → { code: string }` (public), `activate({ licenseFile: string }) → { result: 'ok' }` (public — verifies and stores). These are public, NOT protected (the owner must reach activation before unlocking the books).

`status().mode` is **DERIVED from the existing `trialState()`**, not from a second trial computation: read `trialState()`; if a stored license verifies → `mode='active'`; else if `trialState().readOnly` (or `expired`) → `mode='readonly'`; else → `mode='trial'`. `status()` adds the license dimension (activated/fingerprint/expiresAt) on top of the trial dimension Plan 1 already owns.

- [ ] **Step 1: Write the failing store test**

```ts
// tests/main/services/license/store.test.ts
import { it, expect } from 'vitest'
import { makeMemoryStore } from '../../../../src/main/services/license/store'
import type { SignedLicense } from '../../../../src/main/services/license/verify'

const lic: SignedLicense = { payload: { fingerprint: 'fp', expiresAt: null, licenseId: 'L1', issuedAt: 0 }, signatureB64: 'sig' }

it('reads back what it wrote and clears', () => {
  const s = makeMemoryStore()
  expect(s.read()).toBeNull()
  s.write(lic)
  expect(s.read()).toEqual(lic)
  s.clear()
  expect(s.read()).toBeNull()
})
```

- [ ] **Step 2: Write the failing router test** (the router lives in Plan 1's `services/license/index.ts`; this test exercises Plan 4's appended `status`/`deviceCode`/`activate` and proves `status().mode` is derived from the existing `trialState()`)

```ts
// tests/main/services/license/router.test.ts
import { it, expect, beforeEach } from 'vitest'
import { generateKeyPairSync, sign } from 'crypto'
import { openDb, runMigrations } from '../../../../src/main/db/client'
import { seed } from '../../../../src/main/db/seed'
import { appMeta } from '../../../../src/main/db/schema'
import { router } from '../../../../src/main/trpc/router'
// licenseRouter is Plan 1's EXISTING const router (trialState only). Plan 4 appends status/deviceCode/
// activate IN PLACE. There is NO makeLicenseRouter factory — license-verify deps are injected via the
// module setter __setLicenseDeps, exactly like Plan 1's __setSignedStore for the trial store.
import { licenseRouter, __setLicenseDeps, __setSignedStore } from '../../../../src/main/services/license'
import { makeMemoryStore } from '../../../../src/main/services/license/store'
import type { LicensePayload } from '../../../../src/main/services/license/verify'

const { publicKey, privateKey } = generateKeyPairSync('ed25519')
const verifyKeyPem = publicKey.export({ type: 'spki', format: 'pem' }) as string
const FP = 'device-fp'
const DAY = 86_400_000

function signLicenseFile(payload: LicensePayload): string {
  const canon = JSON.stringify({ fingerprint: payload.fingerprint, expiresAt: payload.expiresAt, licenseId: payload.licenseId, issuedAt: payload.issuedAt })
  const signatureB64 = sign(null, Buffer.from(canon), privateKey).toString('base64')
  return JSON.stringify({ payload, signatureB64 })
}

let db: ReturnType<typeof openDb>
function setMeta(key: string, value: string) {
  db.insert(appMeta).values({ key, value }).onConflictDoUpdate({ target: appMeta.key, set: { value } }).run()
}
// The router is now-NON-injectable (it uses the real now()=Date.now()), so anchor first_run_at
// RELATIVE to Date.now() instead of freezing time — this matches the production router exactly.
const caller = () => router({ license: licenseRouter }).createCaller({ db, token: null })

beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db)
  // fresh in-memory signed-store per test so a prior test's first_run_at can't leak across cases
  const sig: Record<string, string> = {}
  __setSignedStore({ get: (k) => sig[k] ?? null, set: (k, v) => { sig[k] = v } })
})

it('returns a device code derived from the fingerprint', async () => {
  __setLicenseDeps({ store: makeMemoryStore(), fingerprint: () => FP, verifyKeyPem })
  const out = await caller().license.deviceCode()
  expect(out.code).toContain(FP.slice(0, 6).toUpperCase()) // code is upper-cased
})

it('reports trial mode and derives status().mode from trialState()', async () => {
  __setLicenseDeps({ store: makeMemoryStore(), fingerprint: () => FP, verifyKeyPem })
  setMeta('first_run_at', String(Date.now() - 5 * DAY)) // 5 days into the 30-day trial
  const c = caller()
  const out = await c.license.status()
  expect(out.mode).toBe('trial')
  expect(out.activated).toBe(false)
  const trial = await c.license.trialState() // Plan 1's superset shape
  expect(trial.daysLeft).toBe(25) // 30 - 5
  expect(trial.readOnly).toBe(false)
  expect(trial.expired).toBe(false)
})

it('drops to readonly when the trial is over (trialState.readOnly) and no license is stored', async () => {
  __setLicenseDeps({ store: makeMemoryStore(), fingerprint: () => FP, verifyKeyPem })
  setMeta('first_run_at', String(Date.now() - 40 * DAY)) // past the 30-day trial
  const c = caller()
  expect((await c.license.trialState()).readOnly).toBe(true)
  expect((await c.license.status()).mode).toBe('readonly') // derived, not re-computed
})

it('activates with a valid signed license and then reports active', async () => {
  const store = makeMemoryStore()
  __setLicenseDeps({ store, fingerprint: () => FP, verifyKeyPem })
  const file = signLicenseFile({ fingerprint: FP, expiresAt: null, licenseId: 'L1', issuedAt: 0 })
  const c = caller()
  const r = await c.license.activate({ licenseFile: file })
  expect(r.result).toBe('ok')
  expect((await c.license.status()).mode).toBe('active')
})

it('rejects activation of a license bound to a different device', async () => {
  __setLicenseDeps({ store: makeMemoryStore(), fingerprint: () => FP, verifyKeyPem })
  const file = signLicenseFile({ fingerprint: 'WRONG', expiresAt: null, licenseId: 'L1', issuedAt: 0 })
  await expect(caller().license.activate({ licenseFile: file })).rejects.toThrow()
})

it('clearing a stored license drops status() back to trial (transfer-by-clear)', async () => {
  const store = makeMemoryStore()
  __setLicenseDeps({ store, fingerprint: () => FP, verifyKeyPem })
  setMeta('first_run_at', String(Date.now() - 5 * DAY))
  const c = caller()
  await c.license.activate({ licenseFile: signLicenseFile({ fingerprint: FP, expiresAt: null, licenseId: 'L1', issuedAt: 0 }) })
  expect((await c.license.status()).mode).toBe('active')
  store.clear()
  expect((await c.license.status()).mode).toBe('trial')
})
```

(The `clockRolledBack` flag and the read-only ENFORCEMENT live with Plan 1's `trialState()` tests — Plan 4 does not re-test them here per the ownership boundary above.)

- [ ] **Step 3: Run them — expect FAIL.** Run: `npx vitest run tests/main/services/license/store.test.ts tests/main/services/license/router.test.ts` — Expected: FAIL with "Cannot find module .../license/store".

- [ ] **Step 4: Write the minimal implementations**

```ts
// src/main/services/license/store.ts
import { readFileSync, writeFileSync, existsSync, rmSync } from 'fs'
import type { SignedLicense } from './verify'

export type LicenseStore = {
  read: () => SignedLicense | null
  write: (l: SignedLicense) => void
  clear: () => void
}

export function makeMemoryStore(): LicenseStore {
  let held: SignedLicense | null = null
  return {
    read: () => held,
    write: (l) => { held = l },
    clear: () => { held = null },
  }
}

export function makeSafeStorageStore(filePath: string): LicenseStore {
  // safeStorage is imported lazily so the module loads in non-electron test envs
  return {
    read() {
      if (!existsSync(filePath)) return null
      try {
        const { safeStorage } = require('electron')
        const plain = safeStorage.decryptString(readFileSync(filePath))
        return JSON.parse(plain) as SignedLicense
      } catch {
        return null
      }
    },
    write(l) {
      const { safeStorage } = require('electron')
      writeFileSync(filePath, safeStorage.encryptString(JSON.stringify(l)))
    },
    clear() {
      if (existsSync(filePath)) rmSync(filePath)
    },
  }
}
```

EXTEND Plan 1's `src/main/services/license/index.ts` **in place** — do NOT create `src/main/routers/license.ts`. The real file is a plain `export const licenseRouter = router({ trialState })` (no factory) with a module-level `SIGNED` store and `__setSignedStore`, importing `now` from `lib/time` and `trialState`/`recordFirstRun` from `./trial`. Plan 4's edit is purely additive: add a `LicenseVerifyDeps` holder + `__setLicenseDeps` setter (mirroring `__setSignedStore`), add the `LicenseStatus` type, and append three procedures to the SAME `router({ ... })`. The trial-state computation is Plan 1's pure `trialState(db, nowMs, signedStore)` — `status()` calls it with `now()`/`SIGNED` and only DERIVES `mode` from the result (never re-computes the trial, never reads `app_meta` itself).

```ts
// src/main/services/license/index.ts — Plan 4 ADDITIVE edit (Plan 1 owns the trialState part).
// The real file is a plain const router with a module-level signed store + __setSignedStore — NOT a
// factory. Plan 4 mirrors that pattern: a module-level license-verify deps holder + __setLicenseDeps.
import { z } from 'zod'
import { router, publicProcedure } from '../../trpc/trpc'
import { appError } from '../../trpc/errors'
import { trialState, recordFirstRun, type SignedStore } from './trial'
import { now } from '../../lib/time'
import { verifyLicense, type SignedLicense } from './verify'
import type { LicenseStore } from './store'

// ── Plan 1 (unchanged) ───────────────────────────────────────────────
const memSigned: Record<string, string> = {}
let SIGNED: SignedStore = { get: (k) => memSigned[k] ?? null, set: (k, v) => { memSigned[k] = v } }
export function __setSignedStore(s: SignedStore): void { SIGNED = s }

// ── Plan 4 additions ─────────────────────────────────────────────────
export type LicenseVerifyDeps = { store: LicenseStore; fingerprint: () => string; verifyKeyPem: string }
export type LicenseStatus = { activated: boolean; mode: 'active' | 'trial' | 'readonly'; fingerprint: string; expiresAt: number | null }
let LICENSE: LicenseVerifyDeps | null = null
export function __setLicenseDeps(d: LicenseVerifyDeps): void { LICENSE = d } // wired once at app startup
function lic(): LicenseVerifyDeps {
  if (!LICENSE) throw new Error('license deps not wired')
  return LICENSE
}

export const licenseRouter = router({
  // Plan 1 (unchanged):
  trialState: publicProcedure.query(({ ctx }) => {
    const t = now()
    recordFirstRun(ctx.db, t, SIGNED)
    return trialState(ctx.db, t, SIGNED)
  }),
  // Plan 4 appends to the SAME router:
  deviceCode: publicProcedure.query(() => {
    const fp = lic().fingerprint()
    return { code: `${fp.slice(0, 6)}-${fp.slice(6, 12)}-${fp.slice(12, 18)}`.toUpperCase() }
  }),
  status: publicProcedure.query(({ ctx }): LicenseStatus => {
    const d = lic()
    const fp = d.fingerprint()
    const t = now()
    const stored = d.store.read()
    if (stored) {
      const v = verifyLicense(stored, fp, d.verifyKeyPem, t)
      if (v.valid) return { activated: true, mode: 'active', fingerprint: fp, expiresAt: v.payload.expiresAt }
    }
    // DERIVE mode from Plan 1's trialState (readOnly already folds in expired || clockRolledBack):
    const trial = trialState(ctx.db, t, SIGNED)
    return { activated: false, mode: trial.readOnly ? 'readonly' : 'trial', fingerprint: fp, expiresAt: null }
  }),
  activate: publicProcedure.input(z.object({ licenseFile: z.string().min(1) })).mutation(({ input }) => {
    const d = lic()
    let signed: SignedLicense
    try { signed = JSON.parse(input.licenseFile) } catch { throw appError('VALIDATION', 'license.malformed') }
    const v = verifyLicense(signed, d.fingerprint(), d.verifyKeyPem, now())
    if (!v.valid) {
      const key = v.reason === 'fingerprint' ? 'license.wrongDevice'
        : v.reason === 'expired' ? 'license.expired' : 'license.invalid'
      throw appError('VALIDATION', key)
    }
    d.store.write(signed)
    return { result: 'ok' as const }
  }),
})
```

**Transfer is NOT a new public procedure.** The frozen manifest fixes license at exactly `status`/`deviceCode`/`activate`/`trialState` — Plan 4 invents no `deactivate`/`clear` procedure. The transfer button (V4.2.4) is a **concrete documented "import a reissued license file" flow wired to `activate`**: tapping it opens the same paste/import area the activation screen uses, so the owner who received a reissued node-locked file (re-bound to the new fingerprint by the external Keygen step, spec §14) imports it and `activate` re-binds the install. The store's `clear()` exists (used by the router-test transfer-by-clear case and by `activate`-overwrite) but is not exposed as IPC. This is a real action against the frozen surface, not a no-op button.

The barrel is NOT touched (Plan 1 imports the `licenseRouter` const once). Instead, the license-verify deps are wired ONCE at app startup in `src/main/index.ts` by calling `__setLicenseDeps(...)` (mirroring how the production signed-store would be wired via `__setSignedStore`). The fingerprint source wires a **real** MAC/volume fallback (not hardcoded empty arrays):

```ts
// in src/main/index.ts at startup (after openDb, before windows open):
//   import { networkInterfaces } from 'os'
//   import { __setLicenseDeps } from './services/license'
//   import { makeSafeStorageStore } from './services/license/store'
//   import { deriveFingerprint } from './services/license/fingerprint'
//   __setLicenseDeps({
//     store: makeSafeStorageStore(/* userData/license.bin */),
//     fingerprint: () => deriveFingerprint({
//       machineId: () => require('node-machine-id').machineIdSync(true),
//       macAddresses: () => Object.values(networkInterfaces()).flat()
//         .filter((n): n is NonNullable<typeof n> => !!n && !n.internal).map((n) => n.mac).filter((m) => m && m !== '00:00:00:00:00:00'),
//       volumeSerial: () => readVolumeSerial(),   // real provider (see fingerprint note below)
//     }),
//     verifyKeyPem: LICENSE_VERIFY_KEY_PEM,
//   })
```

**Fingerprint fallback policy (explicit):** `machineId` (node-machine-id) is the PRIMARY and, in v1, the sole source that drives a non-empty fingerprint — the MAC/volume material is consumed ONLY in `deriveFingerprint`'s fallback branch (machineId empty/throws). `macAddresses` is wired to a real `os.networkInterfaces()` reader; `volumeSerial` is wired to a real provider (Windows `vol`/WMIC serial on win32, blank elsewhere). If a real volume-serial provider is unavailable on a target platform it returns `''` and the MAC list alone carries the fallback — this inertness is intentional and documented, not an accidental hardcoded empty.

MERGE into the **existing** `license:` block in `src/renderer/i18n/ar.ts` — it already holds `readOnly` and `trialDaysLeft` (consumed by `Shell.tsx`/the read-only banner), so add the new keys INTO that object. Do NOT re-open a second `license:` key: a duplicate object literal is a TS/lint error and would silently drop the existing keys.

```ts
license: {
  readOnly: '/* KEEP the existing value */',     // already present — Shell.tsx depends on it
  trialDaysLeft: '/* KEEP the existing value */', // already present
  title: 'الترخيص',
  trialTitle: 'تجربتك لسه شغالة',
  daysLeft: 'فاضل {n} يوم',
  activateCta: 'فعّل البرنامج',
  deviceCode: 'كود الجهاز',
  sendWhatsapp: 'ابعت الكود على واتساب',
  pasteLicense: 'الصق كود الرخصة',
  importFile: 'استورد ملف',
  activate: 'فعّل',
  activated: 'البرنامج مفعّل — مدى الحياة',
  wrongDevice: 'الرخصة مربوطة بجهاز تاني — كلّمنا على واتساب',
  expired: 'الرخصة انتهت',
  invalid: 'الكود مش مظبوط — راجعه وجرّب تاني',
  malformed: 'ملف الرخصة تالف',
  clockRolledBack: 'ساعة الجهاز اترجعت — صحّح التاريخ والوقت وافتح تاني',
  recheck: 'افحص تاني',
  transfer: 'نقل الترخيص لجهاز جديد',
  transferConfirm: 'هنشيل الرخصة من الجهاز ده عشان تفعّلها على جهاز تاني — متأكد؟',
  transferDone: 'اتشالت الرخصة من الجهاز ده — فعّلها على الجهاز الجديد',
  reissueHint: 'وصلتك رخصة جديدة؟ استوردها هنا',
},
```

The `transfer`/`reissueHint` keys label the concrete "import a reissued license file" action below (V4.2.4) — wired to `activate`, not a no-op. (The `transferConfirm`/`transferDone` keys remain available for a future deactivate-confirm copy but are not wired to any IPC in v1, since the frozen manifest exposes no `deactivate` procedure.)

- [ ] **Step 5: Run them — expect PASS.** Run: `npx vitest run tests/main/services/license/store.test.ts tests/main/services/license/router.test.ts && npx tsc -p tsconfig.node.json --noEmit && npx tsc -p tsconfig.web.json --noEmit` — Expected: PASS (7 tests green) and a clean typecheck. The `license` barrel registration is unchanged (Plan 1's single registration of the `licenseRouter` const); only the const's body grew (three appended procedures + the `__setLicenseDeps` module seam).

- [ ] **Step 6: Commit**: `git add -A && git commit -m "feat: license store, activation, and device-code on the unified license router"`

---

### Task V4.2.4: Activation screen + LicensePanel + register append-only

**Files:**
- Create: `src/renderer/screens/activation/ActivationScreen.tsx`, `src/renderer/screens/settings/panels/LicensePanel.tsx`, `src/renderer/stores/license.ts`
- Modify: `src/renderer/app/settings/index.ts` (side-effect import so `LicensePanel` self-registers — the `BackupPanel` pattern, NOT `registry.ts`); `src/renderer/app/Shell.tsx` (MOUNT `ActivationScreen` full-screen ahead of the lock gate — Step 4 below; without this the screen is dead code)
- Test: `tests/renderer/screens/activation/ActivationScreen.test.tsx`

**Interfaces:**
- Consumes (Plan 0): `Button`, `Input`, `Badge`, `EmptyState` from `src/renderer/components`; `t` from `src/renderer/i18n`; the renderer tRPC client (`trpc.license.*`); `registerSettingsPanel`. Consumes the `license.*` i18n keys (V4.2.3), the `LicenseStatus`/`TrialState` shapes, and the agreed visual spec (V4.2.1).
- Produces: `ActivationScreen` (renders trial / activation / clock-rollback states from `trpc.license.status` + `trpc.license.trialState`); `LicensePanel` settings component (shows activated status, the device code, and a **concrete transfer action** — see below). The QR is generated locally (V4.4 sticker lib's bwip-js QR or a small inline encoder) to a `data:` URI so it satisfies the strict CSP.

**Transfer flow (Fix — concrete, not a no-op).** The frozen manifest fixes license at exactly `status`/`deviceCode`/`activate`/`trialState`; Plan 4 invents no `deactivate` IPC. The transfer button is therefore a real, documented **"import a reissued license file"** action wired to `activate`: tapping `t('license.transfer')` reveals the same paste/import area the activation screen uses, with the `t('license.reissueHint')` hint, and submits through `trpc.license.activate`. The external Keygen step (re-binding the license to the new device's fingerprint, spec §14) is the documented prerequisite that produces that reissued file; the button opens the in-app side of that flow. The store's `clear()` exists (router-test transfer-by-clear) but is not exposed as IPC. A test asserts the button reveals the import field and that activating a reissued file calls `trpc.license.activate`.

- [ ] **Step 1: Write the failing test**

```tsx
// @vitest-environment jsdom
// tests/renderer/screens/activation/ActivationScreen.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

const activate = vi.fn().mockResolvedValue({ result: 'ok' })
vi.mock('../../../../src/renderer/lib/trpc', () => ({
  trpc: {
    license: {
      status: { useQuery: () => ({ data: { activated: false, mode: 'trial', fingerprint: 'abcdef0123', expiresAt: null } }) },
      trialState: { useQuery: () => ({ data: { firstRunAt: 0, daysLeft: 12, clockRolledBack: false } }) },
      deviceCode: { useQuery: () => ({ data: { code: 'ABCDEF-012345-6789AB' } }) },
      activate: { useMutation: () => ({ mutateAsync: activate }) },
    },
  },
}))

import { ActivationScreen } from '../../../../src/renderer/screens/activation/ActivationScreen'

it('shows the trial countdown and the activate CTA', () => {
  render(<ActivationScreen />)
  expect(screen.getByText('تجربتك لسه شغالة')).toBeTruthy()
  expect(screen.getByText('فعّل البرنامج')).toBeTruthy()
})

it('shows the device code and submits a pasted license', async () => {
  render(<ActivationScreen />)
  fireEvent.click(screen.getByText('فعّل البرنامج'))
  expect(screen.getByText('ABCDEF-012345-6789AB')).toBeTruthy()
  fireEvent.change(screen.getByPlaceholderText('الصق كود الرخصة'), { target: { value: '{"payload":{},"signatureB64":"x"}' } })
  fireEvent.click(screen.getByText('فعّل'))
  await waitFor(() => expect(activate).toHaveBeenCalledOnce())
})

import { LicensePanel } from '../../../../src/renderer/screens/settings/panels/LicensePanel'

it('reveals the reissued-license import field on transfer and activates the imported file', async () => {
  render(<LicensePanel />)
  // the import field is hidden until the transfer action is invoked
  expect(screen.queryByPlaceholderText('الصق كود الرخصة')).toBeNull()
  fireEvent.click(screen.getByText('نقل الترخيص لجهاز جديد'))
  expect(screen.getByText('وصلتك رخصة جديدة؟ استوردها هنا')).toBeTruthy()
  fireEvent.change(screen.getByPlaceholderText('الصق كود الرخصة'), { target: { value: '{"payload":{},"signatureB64":"x"}' } })
  fireEvent.click(screen.getByText('فعّل'))
  await waitFor(() => expect(activate).toHaveBeenCalledOnce()) // wired to trpc.license.activate, not a no-op
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/renderer/screens/activation/ActivationScreen.test.tsx` — Expected: FAIL with "Cannot find module .../activation/ActivationScreen".

- [ ] **Step 3: Write the minimal implementation**

```ts
// src/renderer/stores/license.ts
import { create } from 'zustand'

type View = 'trial' | 'activate'
type LicenseUiState = { view: View; showActivate: () => void; showTrial: () => void }

export const useLicenseStore = create<LicenseUiState>((set) => ({
  view: 'trial',
  showActivate: () => set({ view: 'activate' }),
  showTrial: () => set({ view: 'trial' }),
}))
```

```tsx
// src/renderer/screens/activation/ActivationScreen.tsx
import { useState } from 'react'
import { t } from '../../i18n'
import { Button, Input, Badge } from '../../components'
import { trpc } from '../../lib/trpc'
import { useLicenseStore } from '../../stores/license'

function trialTone(daysLeft: number): 'brand' | 'warn' | 'danger' {
  if (daysLeft <= 1) return 'danger'
  if (daysLeft <= 5) return 'warn'
  return 'brand'
}

export function ActivationScreen() {
  const status = trpc.license.status.useQuery()
  const trial = trpc.license.trialState.useQuery()
  const deviceCode = trpc.license.deviceCode.useQuery()
  const activate = trpc.license.activate.useMutation()
  const { view, showActivate } = useLicenseStore()
  const [licenseFile, setLicenseFile] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (trial.data?.clockRolledBack) {
    return (
      <div role="alertdialog">
        <p>{t('license.clockRolledBack')}</p>
        <Button variant="secondary" onClick={() => status.refetch()}>{t('license.recheck')}</Button>
      </div>
    )
  }

  if (view === 'activate' || status.data?.mode === 'readonly') {
    async function submit() {
      setError(null)
      try { await activate.mutateAsync({ licenseFile }) }
      catch (e: any) { setError(t((e?.data?.app?.messageKey ?? 'license.invalid') as any)) }
    }
    return (
      <div>
        <h1>{t('license.activate')}</h1>
        <div className="yomeya-num" dir="ltr">{deviceCode.data?.code}</div>
        <Button variant="secondary">{t('license.sendWhatsapp')}</Button>
        <Input placeholder={t('license.pasteLicense')} value={licenseFile} onChange={(e) => setLicenseFile(e.target.value)} />
        <Button variant="primary" onClick={submit}>{t('license.activate')}</Button>
        {error && <p role="alert">{error}</p>}
      </div>
    )
  }

  const daysLeft = trial.data?.daysLeft ?? 0
  return (
    <div>
      <h1>{t('license.trialTitle')}</h1>
      <Badge tone={trialTone(daysLeft)}>{t('license.daysLeft').replace('{n}', String(daysLeft))}</Badge>
      <Button variant="primary" onClick={showActivate}>{t('license.activateCta')}</Button>
    </div>
  )
}
```

```tsx
// src/renderer/screens/settings/panels/LicensePanel.tsx
import { useState } from 'react'
import { t } from '../../../i18n'
import { Badge, Button, Input } from '../../../components'
import { trpc } from '../../../lib/trpc'

export function LicensePanel() {
  const status = trpc.license.status.useQuery()
  const deviceCode = trpc.license.deviceCode.useQuery()
  const activate = trpc.license.activate.useMutation()
  const [importing, setImporting] = useState(false)
  const [licenseFile, setLicenseFile] = useState('')
  const [error, setError] = useState<string | null>(null)

  // Transfer = import the reissued, re-bound license file (the external Keygen step rebinds it to
  // this device's fingerprint). Concrete action wired to activate — not a no-op.
  async function submit() {
    setError(null)
    try { await activate.mutateAsync({ licenseFile }); setImporting(false) }
    catch (e: any) { setError(t((e?.data?.app?.messageKey ?? 'license.invalid') as any)) }
  }

  return (
    <section>
      <h2>{t('license.title')}</h2>
      {status.data?.activated
        ? <Badge tone="success" solid>{t('license.activated')}</Badge>
        : <Badge tone="warn">{t('license.trialTitle')}</Badge>}
      <div className="yomeya-num" dir="ltr">{deviceCode.data?.code}</div>
      <Button variant="secondary" onClick={() => setImporting(true)}>{t('license.transfer')}</Button>
      {importing && (
        <div>
          <p>{t('license.reissueHint')}</p>
          <Input placeholder={t('license.pasteLicense')} value={licenseFile} onChange={(e) => setLicenseFile(e.target.value)} />
          <Button variant="primary" onClick={submit}>{t('license.activate')}</Button>
          {error && <p role="alert">{error}</p>}
        </div>
      )}
    </section>
  )
}
```

Register the panel via the established pattern — a module-scope call at the BOTTOM of `LicensePanel.tsx` (shape `{ key, titleKey, Component }` — note `titleKey`/`Component`, NOT `labelKey`/`component`), then a side-effect import in `src/renderer/app/settings/index.ts`:

```ts
// bottom of LicensePanel.tsx (with `import { registerSettingsPanel } from '../../../app/settings/registry'` up top):
registerSettingsPanel({ key: 'license', titleKey: 'license.title', Component: LicensePanel })
// append to src/renderer/app/settings/index.ts (this is what runs the registration):
import '../../screens/settings/panels/LicensePanel'
```

- [ ] **Step 4: Wire `ActivationScreen` into the boot/shell gate.** Without this the screen is dead code — `Shell.tsx` currently branches only on `lockState` (PIN), with no concept of license mode. In `src/renderer/app/Shell.tsx`, fetch `license.status()` alongside the existing `trialState()` mount effect and render `ActivationScreen` full-screen AHEAD of the lock gate when the license is unusable:

```tsx
// in Shell(), alongside the existing trialState effect:
const [licenseMode, setLicenseMode] = React.useState<'active' | 'trial' | 'readonly' | null>(null)
React.useEffect(() => {
  let cancelled = false
  ;(async () => {
    try {
      const client = makeTrpcClient()
      const s = await client.license.status.query()
      // license OVERRIDES the raw trial: a valid license must NOT be read-only even past day 30.
      if (!cancelled) { setLicenseMode(s.mode); setReadOnly(s.mode === 'readonly') }
    } catch { /* IPC bridge unavailable in test/jsdom */ }
  })()
  return () => { cancelled = true }
}, [setReadOnly])

// gate BEFORE the lock gate — an unusable license blocks even the PIN screen:
if (licenseMode === 'readonly') {
  return <div dir="rtl"><ActivationScreen /></div>
}
```

This also corrects a latent bug: `setReadOnly` must track `license.status().mode === 'readonly'` (which already returns `'active'` for a valid stored license), NOT the raw `trialState().readOnly` the current Shell effect uses — otherwise an activated owner past day 30 would be wrongly blocked from selling. Keep the trial-countdown sub-state of `ActivationScreen` reachable from `LicensePanel`/an in-app affordance (it is NOT a boot gate during an active trial).

**Clock-rollback wiring (otherwise the clock-rollback sub-state is unreachable).** `trialState().clockRolledBack` only goes true if `app_meta.last_seen_at` is being written — but Plan 1's `tickLastSeen()` is currently called from no entry point, so the flag is always `false` in the built app. For the V4.2.1/V4.2.4 clock-rollback notice to ever fire, add a `tickLastSeen(db, now())` call at app startup and on a periodic timer in `src/main/index.ts` (and have the shell render `ActivationScreen` when `trialState().clockRolledBack` is true, alongside the `readonly` branch).

**Error-envelope robustness.** `activate()` rejections are translated via `e?.data?.app?.messageKey` (`license.wrongDevice`/`expired`/`malformed`/`invalid`). A still-open tRPC-v11 ipc-shim quirk (CLAUDE.md "Known issue") can strip the `data.app` envelope from ERROR responses in the **built** app, so the specific reason may be lost. The `?? 'license.invalid'` fallback already prevents a crash; for accurate messaging, prefer keying off the surviving standard tRPC error `code` + `err.message` (as the auth-fix did) rather than depending on `data.app.messageKey` surviving the transport.

- [ ] **Step 5: Run it — expect PASS.** Run: `npx vitest run tests/renderer/screens/activation/ActivationScreen.test.tsx` — Expected: PASS (3 tests green, including the LicensePanel transfer-reveals-import-then-activate flow).

- [ ] **Step 6: Commit**: `git add -A && git commit -m "feat: activation screen and license settings panel"`

---

### Task V4.3.1: Updater service — snapshot-gated install + transactional migration with rollback

**Files:**
- Create: `src/main/services/updater.ts`
- Test: `tests/main/services/updater.test.ts`

**Interfaces:**
- Consumes (Plan 0): `runMigrations` from `src/main/db/client.ts` (the DEFAULT `migrate` fn injected at the wiring site; the rollback test injects a throwing stub instead). Consumes Plan 1's backup ENGINE seam (frozen in Plan 0's Cross-Plan Seam Contract) — **two-arg signatures**: `takeSnapshot(db, destPath): { path: string; manifest: BackupManifest }` and `restoreSnapshot(livePath, snapshotPath): Promise<void>` from `src/main/services/backup/`. The updater does NOT fork backup — it BINDS those args at the wiring site: `snapshotNow: async () => ({ path: takeSnapshot(db, genPreUpdatePath()).path })` and `restoreSnapshot: (snapshotPath) => restoreSnapshot(livePath, snapshotPath)`.
- Produces:
  - `type UpdaterStatus = { state: 'idle' | 'checking' | 'available' | 'downloading' | 'downloaded' | 'error'; version?: string; progress?: number; error?: string }`;
  - `type UpdaterDeps = { electronCheck: () => Promise<{ version: string } | null>; download: (onProgress: (pct: number) => void) => Promise<void>; quitAndInstall: () => void; snapshotNow: () => Promise<{ path: string }>; restoreSnapshot: (path: string) => Promise<void>; persistPendingSnapshot: (path: string) => void }` — `snapshotNow`/`restoreSnapshot` BIND Plan 1's two-arg engine fns at the wiring site (`snapshotNow = async () => ({ path: takeSnapshot(db, genPreUpdatePath()).path })`, `restoreSnapshot = (p) => restoreSnapshot(livePath, p)`); `persistPendingSnapshot` writes `app_meta.pending_update_snapshot` (wiring site supplies an `upsertAppMeta`-backed fn).
  - `createUpdater(deps: UpdaterDeps)` returning `{ getStatus(): UpdaterStatus; check(): Promise<UpdaterStatus>; downloadUpdate(): Promise<UpdaterStatus>; installNow(): Promise<{ ok: boolean }>; startSchedule(intervalMs: number): () => void }`. `installNow` ALWAYS snapshots first (if the snapshot throws, the install is refused — `{ ok: false }`); on success it **persists the snapshot path via `persistPendingSnapshot`** (so the next launch can find it after the process exits) and then calls `quitAndInstall`.
  - `runPostUpdateMigration(db, snapshotPath: string, deps: { restoreSnapshot: (path: string) => Promise<void>; migrate: (db: BetterSQLite3Database<any>) => void }): Promise<{ ok: boolean; rolledBack: boolean }>` — takes an **injectable** `migrate` fn (defaulting at the wiring site to `runMigrations`), runs it directly — it does NOT re-wrap in `db.transaction(...)`, because the default `runMigrations`/drizzle `migrate()` already opens its own per-file transaction and better-sqlite3 forbids nested BEGIN (the rollback guarantee is the file-level snapshot restore, not a SQL txn); on a migration throw it calls `restoreSnapshot(snapshotPath)` and returns `{ ok: false, rolledBack: true }`. If `restoreSnapshot` ITSELF throws, the error surfaces (recovery-of-recovery is not swallowed). The **host launch flow** reads `app_meta.pending_update_snapshot`, calls this with that path when present, and **deletes the key after the result (success OR rollback)** so a snapshot is consumed exactly once.

- [ ] **Step 1: Write the failing test**

```ts
// tests/main/services/updater.test.ts
import { it, expect, vi } from 'vitest'
import { createUpdater, runPostUpdateMigration, type UpdaterDeps } from '../../../src/main/services/updater'
import { openDb } from '../../../src/main/db/client'

function deps(over: Partial<UpdaterDeps> = {}): UpdaterDeps {
  return {
    electronCheck: vi.fn().mockResolvedValue({ version: '1.2.0' }),
    download: vi.fn().mockImplementation(async (cb) => { cb(100) }),
    quitAndInstall: vi.fn(),
    snapshotNow: vi.fn().mockResolvedValue({ path: '/snap/pre.db' }),
    restoreSnapshot: vi.fn().mockResolvedValue(undefined),
    persistPendingSnapshot: vi.fn(),
    ...over,
  }
}

it('reports an available update after a check', async () => {
  const u = createUpdater(deps())
  expect((await u.check()).state).toBe('available')
  expect(u.getStatus().version).toBe('1.2.0')
})

it('reports idle when no update is available', async () => {
  const u = createUpdater(deps({ electronCheck: vi.fn().mockResolvedValue(null) }))
  expect((await u.check()).state).toBe('idle')
})

it('takes a mandatory snapshot before installing, persists its path, then quits to install', async () => {
  const d = deps()
  const u = createUpdater(d)
  await u.check(); await u.downloadUpdate()
  const r = await u.installNow()
  expect(r.ok).toBe(true)
  expect(d.snapshotNow).toHaveBeenCalledBefore(d.persistPendingSnapshot as any)
  expect(d.persistPendingSnapshot).toHaveBeenCalledWith('/snap/pre.db')        // survives the restart
  expect(d.persistPendingSnapshot).toHaveBeenCalledBefore(d.quitAndInstall as any)
})

it('does not persist a snapshot path when the pre-install snapshot fails', async () => {
  const d = deps({ snapshotNow: vi.fn().mockRejectedValue(new Error('disk full')) })
  const u = createUpdater(d)
  await u.check(); await u.downloadUpdate()
  await u.installNow()
  expect(d.persistPendingSnapshot).not.toHaveBeenCalled()
})

it('refuses to install when the pre-install snapshot fails', async () => {
  const d = deps({ snapshotNow: vi.fn().mockRejectedValue(new Error('disk full')) })
  const u = createUpdater(d)
  await u.check(); await u.downloadUpdate()
  const r = await u.installNow()
  expect(r.ok).toBe(false)
  expect(d.quitAndInstall).not.toHaveBeenCalled()
})

it('rolls back to the pre-update snapshot when the post-update migration fails', async () => {
  const db = openDb(':memory:')
  const restoreSnapshot = vi.fn().mockResolvedValue(undefined)
  // inject a throwing migrate stub — no process.cwd mutation
  const migrate = vi.fn(() => { throw new Error('bad migration') })
  const res = await runPostUpdateMigration(db, '/snap/pre.db', { restoreSnapshot, migrate })
  expect(res).toEqual({ ok: false, rolledBack: true })
  expect(restoreSnapshot).toHaveBeenCalledWith('/snap/pre.db')
})

it('returns ok:true without rolling back when the migration succeeds', async () => {
  const db = openDb(':memory:')
  const restoreSnapshot = vi.fn().mockResolvedValue(undefined)
  const migrate = vi.fn(() => {}) // succeeds
  const res = await runPostUpdateMigration(db, '/snap/pre.db', { restoreSnapshot, migrate })
  expect(res).toEqual({ ok: true, rolledBack: false })
  expect(restoreSnapshot).not.toHaveBeenCalled()
})

it('surfaces the error when recovery itself fails (restoreSnapshot throws)', async () => {
  const db = openDb(':memory:')
  const restoreSnapshot = vi.fn().mockRejectedValue(new Error('restore failed'))
  const migrate = vi.fn(() => { throw new Error('bad migration') })
  // recovery-of-recovery is not silently swallowed
  await expect(runPostUpdateMigration(db, '/snap/pre.db', { restoreSnapshot, migrate })).rejects.toThrow('restore failed')
  expect(restoreSnapshot).toHaveBeenCalledWith('/snap/pre.db')
})

it('checks immediately on launch then repeats after the interval (quiet 6h schedule)', () => {
  vi.useFakeTimers()
  const electronCheck = vi.fn().mockResolvedValue(null)
  const u = createUpdater(deps({ electronCheck }))
  const stop = u.startSchedule(6 * 60 * 60 * 1000)
  expect(electronCheck).toHaveBeenCalledTimes(1)      // immediate check on launch
  vi.advanceTimersByTime(6 * 60 * 60 * 1000)
  expect(electronCheck).toHaveBeenCalledTimes(2)      // one repeat after 6h
  vi.advanceTimersByTime(6 * 60 * 60 * 1000)
  expect(electronCheck).toHaveBeenCalledTimes(3)
  stop()
  vi.advanceTimersByTime(6 * 60 * 60 * 1000)
  expect(electronCheck).toHaveBeenCalledTimes(3)      // stopped: no further checks
  vi.useRealTimers()
})
```

- [ ] **Step 2: Run it — expect FAIL.** Run: `npx vitest run tests/main/services/updater.test.ts` — Expected: FAIL with "Cannot find module .../services/updater".

- [ ] **Step 3: Write the minimal implementation**

```ts
// src/main/services/updater.ts
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
// runMigrations is NOT imported here — it is injected as the default `migrate` at the wiring site
// (src/main/trpc/router.ts), keeping this service pure and the rollback path test-injectable.

export type UpdaterStatus = {
  state: 'idle' | 'checking' | 'available' | 'downloading' | 'downloaded' | 'error'
  version?: string
  progress?: number
  error?: string
}

export type UpdaterDeps = {
  electronCheck: () => Promise<{ version: string } | null>
  download: (onProgress: (pct: number) => void) => Promise<void>
  quitAndInstall: () => void
  snapshotNow: () => Promise<{ path: string }>
  restoreSnapshot: (path: string) => Promise<void>
  // persists the pre-update snapshot path (app_meta.pending_update_snapshot) so the NEXT launch,
  // after this process has exited, knows what to roll back to. Bound to upsertAppMeta at wiring.
  persistPendingSnapshot: (path: string) => void
}

export function createUpdater(deps: UpdaterDeps) {
  let status: UpdaterStatus = { state: 'idle' }

  async function check(): Promise<UpdaterStatus> {
    status = { state: 'checking' }
    try {
      const found = await deps.electronCheck()
      status = found ? { state: 'available', version: found.version } : { state: 'idle' }
    } catch (e: any) {
      status = { state: 'error', error: String(e?.message ?? e) }
    }
    return status
  }

  async function downloadUpdate(): Promise<UpdaterStatus> {
    if (status.state !== 'available') return status
    const version = status.version
    status = { state: 'downloading', version, progress: 0 }
    try {
      await deps.download((pct) => { status = { state: 'downloading', version, progress: pct } })
      status = { state: 'downloaded', version, progress: 100 }
    } catch (e: any) {
      status = { state: 'error', version, error: String(e?.message ?? e) }
    }
    return status
  }

  async function installNow(): Promise<{ ok: boolean }> {
    // pre-install snapshot is mandatory: if it fails, the update is postponed
    let snapshotPath: string
    try {
      snapshotPath = (await deps.snapshotNow()).path
    } catch {
      return { ok: false }
    }
    // persist BEFORE quitting: the migration runs on the next launch, after this process is gone,
    // so the rollback path must survive the restart (app_meta.pending_update_snapshot).
    deps.persistPendingSnapshot(snapshotPath)
    deps.quitAndInstall()
    return { ok: true }
  }

  function startSchedule(intervalMs: number): () => void {
    const id = setInterval(() => { void check() }, intervalMs)
    void check()
    return () => clearInterval(id)
  }

  return { getStatus: () => status, check, downloadUpdate, installNow, startSchedule }
}

export async function runPostUpdateMigration(
  db: BetterSQLite3Database<any>,
  snapshotPath: string,
  deps: { restoreSnapshot: (path: string) => Promise<void>; migrate: (db: BetterSQLite3Database<any>) => void },
): Promise<{ ok: boolean; rolledBack: boolean }> {
  try {
    // Do NOT wrap in db.transaction(): the real `migrate` (drizzle's migrate()) already opens its OWN
    // per-file transaction, and better-sqlite3 forbids a nested BEGIN — wrapping would throw even on a
    // GOOD migration. The rollback guarantee here is the file-level snapshot restore below, not a SQL txn.
    deps.migrate(db)
    return { ok: true, rolledBack: false }
  } catch {
    // restore the pre-update snapshot; if recovery ITSELF throws, let it surface (do not swallow)
    await deps.restoreSnapshot(snapshotPath)
    return { ok: false, rolledBack: true }
  }
}
```

The default `migrate` is `runMigrations` — supplied at the wiring site (`runPostUpdateMigration(db, path, { restoreSnapshot, migrate: runMigrations })`). `runMigrations` stays imported only as that default; the rollback path is exercised by injecting a throwing stub, never by mutating `process.cwd`.

**Next-launch flow (wired in `src/main/index.ts`, not in this pure module):** right after `openDb` + before windows open, read `app_meta.pending_update_snapshot`; if it is set, the app was just updated, so call `runPostUpdateMigration(db, pendingPath, { restoreSnapshot: (p) => restoreSnapshot(livePath, p), migrate: runMigrations })`, then `DELETE FROM app_meta WHERE key='pending_update_snapshot'` **regardless of the result** (success consumes it; rollback already restored, so the stale pointer must not re-fire next boot). `pending_update_snapshot` is a new `app_meta` key — no migration needed (the table is key/value from Plan 0 Task 3). If the key is absent, this is an ordinary launch and nothing runs.

- [ ] **Step 4: Run it — expect PASS.** Run: `npx vitest run tests/main/services/updater.test.ts` — Expected: PASS (8 tests green, including the inject-throwing-migrate rollback, the migrate-succeeds happy path, the recovery-of-recovery surfacing, and the fake-timer immediate-then-6h schedule).

- [ ] **Step 5: Commit**: `git add -A && git commit -m "feat: updater with snapshot-gated install and rollback-on-migration-failure"`

---

### Task V4.3.2: `updater` router + real electron-updater deps + UpdatePanel

**Files:**
- Create: `src/main/routers/updater.ts`, `src/renderer/screens/settings/panels/UpdatePanel.tsx`, `src/renderer/stores/updater.ts`
- Add dependency: `npm i electron-updater` (a production/runtime dependency — `buildUpdaterDeps` imports it in Main; pin a version compatible with Electron 42 / electron-builder 26). It is NOT yet in `package.json`.
- Modify: `src/main/trpc/router.ts` (append `updater`), `src/renderer/i18n/ar.ts` (append `updater.*`), `src/renderer/app/settings/index.ts` (side-effect import so `UpdatePanel` self-registers — the `BackupPanel` pattern, NOT `registry.ts`)
- Test: `tests/main/routers/updater.test.ts`, `tests/renderer/screens/settings/UpdatePanel.test.tsx`

**Interfaces:**
- Consumes (Plan 0): `router`, `protectedProcedure`; the renderer tRPC client; `registerSettingsPanel`. Consumes `createUpdater`, `UpdaterStatus`, `UpdaterDeps` (V4.3.1), and Plan 1's frozen backup ENGINE seam `takeSnapshot(db, destPath)`/`restoreSnapshot(livePath, snapshotPath)` (adapted at the wiring site — `snapshotNow: async () => ({ path: takeSnapshot(db, genPreUpdatePath()).path })`, `restoreSnapshot: (p) => restoreSnapshot(livePath, p)`; never forking backup).
- Produces: `updaterRouter` registered as `appRouter.updater` with `check()` as a **mutation** and `status()` as a **query** (both protected, both `→ UpdaterStatus`); `makeUpdaterRouter(updater)` factory; `buildUpdaterDeps(snapshotNow, restoreSnapshot, persistPendingSnapshot): UpdaterDeps` (wraps `electron-updater`'s `autoUpdater`; the three injected fns bind Plan 1's two-arg engine + the `app_meta.pending_update_snapshot` upsert). `UpdatePanel` React component.
- **Manifest alignment (Fix):** the frozen manifest (Plan 0 Task 15 Step 5) now records `updater.check()` as a mutation and `updater.status()` as a query. The panel's `useMutation`/`useQuery` split matches this exactly — `trpc.updater.check.useMutation()` (a check mutates updater state: idle→checking→available) and `trpc.updater.status.useQuery()` (a pure read). No renderer change is needed; this note records the alignment so the split is intentional, not incidental.

- [ ] **Step 1: Write the failing router test**

```ts
// tests/main/routers/updater.test.ts
import { it, expect, vi } from 'vitest'
import { router } from '../../../src/main/trpc/router'
import { makeUpdaterRouter } from '../../../src/main/routers/updater'
import { createUpdater } from '../../../src/main/services/updater'

function updater() {
  return createUpdater({
    electronCheck: vi.fn().mockResolvedValue({ version: '2.0.0' }),
    download: vi.fn(), quitAndInstall: vi.fn(),
    snapshotNow: vi.fn().mockResolvedValue({ path: '/p' }),
    restoreSnapshot: vi.fn(),
  })
}
const caller = () => router({ updater: makeUpdaterRouter(updater()) }).createCaller({ db: {} as any, token: null })

it('check() reports an available version', async () => {
  expect((await caller().updater.check()).version).toBe('2.0.0')
})

it('status() returns idle before any check', async () => {
  expect((await caller().updater.status()).state).toBe('idle')
})
```

- [ ] **Step 2: Write the failing panel test**

```tsx
// @vitest-environment jsdom
// tests/renderer/screens/settings/UpdatePanel.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

const check = vi.fn().mockResolvedValue({ state: 'available', version: '2.0.0' })
vi.mock('../../../../src/renderer/lib/trpc', () => ({
  trpc: {
    updater: {
      status: { useQuery: () => ({ data: { state: 'idle' } }) },
      check: { useMutation: () => ({ mutateAsync: check }) },
    },
  },
}))

import { UpdatePanel } from '../../../../src/renderer/screens/settings/panels/UpdatePanel'

it('renders the update panel and checks for updates on click', async () => {
  render(<UpdatePanel />)
  expect(screen.getByText('التحديثات')).toBeTruthy()
  fireEvent.click(screen.getByText('افحص التحديثات'))
  await waitFor(() => expect(check).toHaveBeenCalledOnce())
})
```

- [ ] **Step 3: Run them — expect FAIL.** Run: `npx vitest run tests/main/routers/updater.test.ts tests/renderer/screens/settings/UpdatePanel.test.tsx` — Expected: FAIL with "Cannot find module .../routers/updater".

- [ ] **Step 4: Write the minimal implementations**

```ts
// src/main/routers/updater.ts
import { router, protectedProcedure } from '../trpc/trpc'
import { createUpdater, type UpdaterDeps, type UpdaterStatus } from '../services/updater'

export function makeUpdaterRouter(updater: ReturnType<typeof createUpdater>) {
  return router({
    check: protectedProcedure.mutation(async (): Promise<UpdaterStatus> => updater.check()),
    status: protectedProcedure.query((): UpdaterStatus => updater.getStatus()),
  })
}

export function buildUpdaterDeps(
  snapshotNow: () => Promise<{ path: string }>,
  restoreSnapshot: (path: string) => Promise<void>,
  persistPendingSnapshot: (path: string) => void,
): UpdaterDeps {
  return {
    async electronCheck() {
      const { autoUpdater } = await import('electron-updater')
      autoUpdater.autoDownload = false
      const r = await autoUpdater.checkForUpdates()
      return r?.updateInfo ? { version: r.updateInfo.version } : null
    },
    async download(onProgress) {
      const { autoUpdater } = await import('electron-updater')
      autoUpdater.on('download-progress', (p: any) => onProgress(Math.round(p.percent)))
      await autoUpdater.downloadUpdate()
    },
    async quitAndInstall() {
      const { autoUpdater } = await import('electron-updater')
      autoUpdater.quitAndInstall()
    },
    snapshotNow,
    restoreSnapshot,
    persistPendingSnapshot,
  }
}

// the real router is built in index wiring (adapters bind db/livePath; persist upserts app_meta):
// const livePath = CONFIG.livePath
// export const updaterRouter = makeUpdaterRouter(createUpdater(buildUpdaterDeps(
//   async () => ({ path: takeSnapshot(db, genPreUpdatePath()).path }),
//   (p) => restoreSnapshot(livePath, p),
//   (p) => upsertAppMeta(db, 'pending_update_snapshot', p),
// )))
```

```ts
// src/renderer/stores/updater.ts
import { create } from 'zustand'

type UpdaterUiState = { lastChecked: number | null; markChecked: () => void }
export const useUpdaterStore = create<UpdaterUiState>((set) => ({
  lastChecked: null,
  markChecked: () => set({ lastChecked: Date.now() }),
}))
```

```tsx
// src/renderer/screens/settings/panels/UpdatePanel.tsx
import { t } from '../../../i18n'
import { Button } from '../../../components'
import { trpc } from '../../../lib/trpc'
import { useUpdaterStore } from '../../../stores/updater'

export function UpdatePanel() {
  const status = trpc.updater.status.useQuery()
  const check = trpc.updater.check.useMutation()
  const { markChecked } = useUpdaterStore()

  async function runCheck() {
    await check.mutateAsync()
    markChecked()
  }

  const state = status.data?.state ?? 'idle'
  return (
    <section>
      <h2>{t('updater.title')}</h2>
      <p>{t(`updater.state_${state}` as any)}</p>
      <Button variant="secondary" onClick={runCheck}>{t('updater.check')}</Button>
    </section>
  )
}
```

Append to the barrel in `src/main/trpc/router.ts` (append-only — the updater adapts at the wiring site over Plan 1's backup ENGINE seam `takeSnapshot`/`restoreSnapshot`; it never forks backup):

```ts
import { makeUpdaterRouter, buildUpdaterDeps } from '../routers/updater'
import { createUpdater } from '../services/updater'
import { takeSnapshot, restoreSnapshot } from '../services/backup/snapshot' // Plan 1's frozen TWO-ARG engine seam — takeSnapshot is NOT re-exported by the backup barrel index.ts, so import from /snapshot
// Adapters BIND db/livePath over Plan 1's two-arg engine (do not fork); buildUpdaterDeps also wires
// persistPendingSnapshot (upsert app_meta.pending_update_snapshot) since it holds the db handle:
// const appUpdater = createUpdater(buildUpdaterDeps(
//   async () => ({ path: takeSnapshot(db, genPreUpdatePath()).path }), // adapt, do not fork
//   (p) => restoreSnapshot(CONFIG.livePath, p),
// ))
// appRouter = router({ ...existing, updater: makeUpdaterRouter(appUpdater) })
```

**Schedule wiring (Fix — explicit).** At app ready (in `src/main/index.ts`, after the DB and routers are up), start the quiet update schedule once and keep the disposer for shutdown:

```ts
// src/main/index.ts — at app.whenReady, after wiring:
// import { appUpdater } from './trpc/router'  // the createUpdater instance built above (exported for this)
// const stopUpdateSchedule = appUpdater.startSchedule(6 * 60 * 60 * 1000) // quiet check on launch + every 6h
// app.on('before-quit', () => stopUpdateSchedule())
```

`startSchedule(6*60*60*1000)` fires an immediate quiet check on launch then repeats every 6 hours; the fake-timer test in V4.3.1 proves exactly this (immediate call, then one per interval, then silence after the disposer runs).

Append to `src/renderer/i18n/ar.ts` (append-only):

```ts
updater: {
  title: 'التحديثات',
  check: 'افحص التحديثات',
  state_idle: 'البرنامج محدّث',
  state_checking: 'بنفحص...',
  state_available: 'في تحديث جديد',
  state_downloading: 'بننزّل التحديث',
  state_downloaded: 'التحديث جاهز — نركّبه لما تقفل البرنامج',
  state_error: 'مش قادرين نفحص دلوقتي',
  installAfterClose: 'ركّب لما تقفل البرنامج',
  snapshotFirst: 'هناخد نسخة احتياطية الأول',
},
```

Register the panel via the established pattern — a module-scope call at the BOTTOM of `UpdatePanel.tsx` (shape `{ key, titleKey, Component }` — note `titleKey`/`Component`, NOT `labelKey`/`component`), then a side-effect import in `src/renderer/app/settings/index.ts`:

```ts
// bottom of UpdatePanel.tsx (with `import { registerSettingsPanel } from '../../../app/settings/registry'` up top):
registerSettingsPanel({ key: 'updater', titleKey: 'updater.title', Component: UpdatePanel })
// append to src/renderer/app/settings/index.ts (this is what runs the registration):
import '../../screens/settings/panels/UpdatePanel'
```

- [ ] **Step 5: Run them — expect PASS.** Run: `npx vitest run tests/main/routers/updater.test.ts tests/renderer/screens/settings/UpdatePanel.test.tsx && npx tsc -p tsconfig.node.json --noEmit && npx tsc -p tsconfig.web.json --noEmit` — Expected: PASS (3 tests green) and a clean typecheck.

- [ ] **Step 6: Commit**: `git add -A && git commit -m "feat: updater router and update settings panel"`

---

### Task V4.4.1: Design pass — F1 help overlay (UNDRAWN — do this FIRST)

**Files:**
- Create: `docs/superpowers/plans/contracts/design-help-overlay.md`
- Test: (design-review gate, no automated test)

**Interfaces:**
- Consumes: the adherence rules in `docs/DESIGN.md` + `.impeccable/design.json` (the legacy `design/SKILL.md` was removed 2026-06-28); the `Modal`/overlay pattern (fixed overlay `rgba(28,22,12,0.42)`, `--radius-lg` card, `--shadow-modal`, Esc closes); tokens; brand voice.
- Produces: a written, adherence-passing visual spec for the F1 contextual help overlay the implementer (V4.4.3) builds against.

- [ ] **Step 1: Load the design skill + adherence.** Run `frontend-design:frontend-design` / `impeccable`; read `docs/DESIGN.md` + `.impeccable/design.json` (replaced the removed `design/SKILL.md` on 2026-06-28).

- [ ] **Step 2: Draft the overlay spec.** Write `docs/superpowers/plans/contracts/design-help-overlay.md`: the F1 overlay is a non-blocking modal-style panel keyed to the current screen; a `<video>` element plays a bundled ≤60s clip from `resources/help-videos/<screenKey>.mp4` (local file URL — no remote, CSP-safe), with native controls; a one-line Egyptian title `"شرح سريع — {screenName}"`; Esc and a close button dismiss it; if no video exists for the screen, show a one-sentence `EmptyState` with a "ابعتلنا على واتساب" CTA. Use only tokens; pair the help icon with the Arabic label.

- [ ] **Step 3: Self-check against adherence** (semantic tokens, no gradients/blur/bounce, icon+label, one-sentence empty state). Record the pass.

- [ ] **Step 4: Commit**: `git add -A && git commit -m "docs: f1 help overlay visual spec"`

---

### Task V4.4.2: Onboarding service — sticker generation + log collection + router

**Files:**
- Create: `src/main/services/onboarding/sticker.ts`, `src/main/services/onboarding/logs.ts`, `src/main/routers/onboarding.ts`
- Add dependencies: `npm i bwip-js electron-log` (both runtime deps used in Main; neither is in `package.json` yet). The pure services take these as injected `deps` so the unit tests pass without the libs; only the real barrel wiring imports them.
- Modify: `src/main/trpc/router.ts` (append `onboarding`), `src/renderer/i18n/ar.ts` (append `onboarding.*`)
- Test: `tests/main/services/onboarding/sticker.test.ts`, `tests/main/routers/onboarding.test.ts`

**Interfaces:**
- Consumes (Plan 0): `router`, `protectedProcedure`; `appMeta` table; `appError`; `now` from `lib/time.ts`. Consumes the first-run state stored in `app_meta.first_run_at` (Plan 1 writes it; here we only read/flag onboarding completion via a new `app_meta` key `onboarding_done`).
- Produces:
  - `sticker.ts`: `type StickerSpec = { label: string; code: string }`; `type StickerDeps = { toSvg: (opts: { bcid: string; text: string; scale: number }) => string }`; `generateStickerSheet(specs: StickerSpec[], deps: StickerDeps): string` (returns one SVG `<svg>` document laying out N Code128 stickers on a grid; deps wrap `bwip-js`). Gated on the abaya-sticker beta confirmation — the router exposes it but the renderer hides the entry until confirmed.
  - `logs.ts`: `type LogDeps = { logFiles: () => string[]; readFile: (p: string) => string; appVersion: () => string }`; `collectLogs(deps: LogDeps): { version: string; combined: string }` (concatenates the last two log files + version header for the WhatsApp action).
  - `onboarding.ts`: `onboardingRouter` registered as `appRouter.onboarding` with `firstRunState() → { firstRunAt: number | null; done: boolean }`, `completeFirstRun() → { done: true }`, `generateStickers({ specs }) → { svg: string }`, `collectLogs() → { version: string; combined: string }`, `printGuide() → { html: string }` (all protected); plus `makeOnboardingRouter(deps: { sticker: StickerDeps; logs: LogDeps })`.

- [ ] **Step 1: Write the failing sticker test**

```ts
// tests/main/services/onboarding/sticker.test.ts
import { it, expect, vi } from 'vitest'
import { generateStickerSheet, type StickerDeps } from '../../../../src/main/services/onboarding/sticker'

const deps: StickerDeps = {
  toSvg: vi.fn((o) => `<g data-code="${o.bcid}:${o.text}"></g>`),
}

it('lays out one Code128 sticker group per spec inside an svg document', () => {
  const svg = generateStickerSheet(
    [{ label: 'عباية سوداء 54', code: '200001' }, { label: 'عباية كحلي 56', code: '200002' }],
    deps,
  )
  expect(svg.startsWith('<svg')).toBe(true)
  expect(svg).toContain('200001')
  expect(svg).toContain('200002')
  expect(svg).toContain('عباية سوداء 54')
  expect((deps.toSvg as any).mock.calls.every((c: any[]) => c[0].bcid === 'code128')).toBe(true)
})

it('returns an empty-but-valid svg for no specs', () => {
  const svg = generateStickerSheet([], deps)
  expect(svg.startsWith('<svg')).toBe(true)
  expect(svg).toContain('</svg>')
})
```

- [ ] **Step 2: Write the failing router test**

```ts
// tests/main/routers/onboarding.test.ts
import { it, expect, beforeEach, vi } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { appMeta } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'
import { router } from '../../../src/main/trpc/router'
import { makeOnboardingRouter } from '../../../src/main/routers/onboarding'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db) })

const deps = {
  sticker: { toSvg: vi.fn((o: any) => `<g>${o.text}</g>`) },
  logs: { logFiles: () => ['/a.log', '/b.log'], readFile: (p: string) => `lines of ${p}`, appVersion: () => '1.0.0' },
}
const caller = () => router({ onboarding: makeOnboardingRouter(deps) }).createCaller({ db, token: null })

it('reports first-run not done initially, then done after completing', async () => {
  expect((await caller().onboarding.firstRunState()).done).toBe(false)
  await caller().onboarding.completeFirstRun()
  expect((await caller().onboarding.firstRunState()).done).toBe(true)
  expect(db.select().from(appMeta).where(eq(appMeta.key, 'onboarding_done')).get()?.value).toBe('1')
})

it('generates a sticker svg from specs', async () => {
  const out = await caller().onboarding.generateStickers({ specs: [{ label: 'L', code: '2001' }] })
  expect(out.svg).toContain('2001')
})

it('collects the last log files with a version header', async () => {
  const out = await caller().onboarding.collectLogs()
  expect(out.version).toBe('1.0.0')
  expect(out.combined).toContain('/a.log')
  expect(out.combined).toContain('/b.log')
})

it('produces a printable one-page guide html', async () => {
  const out = await caller().onboarding.printGuide()
  expect(out.html).toContain('dir="rtl"')
  expect(out.html).toContain('F9') // shortcuts reference
})
```

- [ ] **Step 3: Run them — expect FAIL.** Run: `npx vitest run tests/main/services/onboarding/sticker.test.ts tests/main/routers/onboarding.test.ts` — Expected: FAIL with "Cannot find module .../onboarding/sticker".

- [ ] **Step 4: Write the minimal implementations**

```ts
// src/main/services/onboarding/sticker.ts
export type StickerSpec = { label: string; code: string }
export type StickerDeps = { toSvg: (opts: { bcid: string; text: string; scale: number }) => string }

const COLS = 4
const CELL_W = 160
const CELL_H = 90

export function generateStickerSheet(specs: StickerSpec[], deps: StickerDeps): string {
  const rows = Math.ceil(specs.length / COLS) || 1
  const cells = specs.map((s, i) => {
    const x = (i % COLS) * CELL_W
    const y = Math.floor(i / COLS) * CELL_H
    const bc = deps.toSvg({ bcid: 'code128', text: s.code, scale: 2 })
    const escLabel = s.label.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    return `<g transform="translate(${x},${y})">${bc}<text x="0" y="${CELL_H - 8}" font-family="Cairo" font-size="12">${escLabel}</text></g>`
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${COLS * CELL_W}" height="${rows * CELL_H}" direction="rtl">${cells}</svg>`
}
```

```ts
// src/main/services/onboarding/logs.ts
export type LogDeps = { logFiles: () => string[]; readFile: (p: string) => string; appVersion: () => string }

export function collectLogs(deps: LogDeps): { version: string; combined: string } {
  const last = deps.logFiles().slice(-2)
  const combined = [`version: ${deps.appVersion()}`, ...last.map((p) => `--- ${p} ---\n${deps.readFile(p)}`)].join('\n')
  return { version: deps.appVersion(), combined }
}
```

```ts
// src/main/routers/onboarding.ts
import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { router, protectedProcedure } from '../trpc/trpc'
import { appMeta } from '../db/schema'
import { generateStickerSheet, type StickerDeps } from '../services/onboarding/sticker'
import { collectLogs, type LogDeps } from '../services/onboarding/logs'

const GUIDE_HTML = `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"></head><body>
<h1>دليل يومية السريع</h1>
<h2>الاختصارات</h2>
<ul><li>F2 كاش</li><li>F3 آجل</li><li>F4 خصم</li><li>F5 بيع سريع</li><li>F8 مرتجع</li><li>F9 تقفيل اليومية</li></ul>
<h2>خطوات التقفيلة</h2>
<ol><li>اضغط F9</li><li>عُدّ الفلوس واكتب المعدود</li><li>اعتمد التقفيلة</li></ol>
<h2>للمساعدة</h2><p>كلّمنا على واتساب</p>
</body></html>`

export function makeOnboardingRouter(deps: { sticker: StickerDeps; logs: LogDeps }) {
  return router({
    firstRunState: protectedProcedure.query(({ ctx }) => {
      const fr = ctx.db.select().from(appMeta).where(eq(appMeta.key, 'first_run_at')).get()
      const done = ctx.db.select().from(appMeta).where(eq(appMeta.key, 'onboarding_done')).get()
      return { firstRunAt: fr ? Number(fr.value) : null, done: done?.value === '1' }
    }),
    completeFirstRun: protectedProcedure.mutation(({ ctx }) => {
      ctx.db.insert(appMeta).values({ key: 'onboarding_done', value: '1' })
        .onConflictDoUpdate({ target: appMeta.key, set: { value: '1' } }).run()
      return { done: true as const }
    }),
    generateStickers: protectedProcedure
      .input(z.object({ specs: z.array(z.object({ label: z.string(), code: z.string() })) }))
      .mutation(({ input }) => ({ svg: generateStickerSheet(input.specs, deps.sticker) })),
    collectLogs: protectedProcedure.query(() => collectLogs(deps.logs)),
    printGuide: protectedProcedure.query(() => ({ html: GUIDE_HTML })),
  })
}
```

Append to the barrel in `src/main/trpc/router.ts` (append-only — real `sticker.toSvg` wraps `bwip-js`, `logs` wraps `electron-log`). Use TOP-LEVEL ESM imports, NOT `require()` — the main bundle is ESM under electron-vite and `require` may not resolve:

```ts
import { makeOnboardingRouter } from '../routers/onboarding'
import * as bwipjs from 'bwip-js'
import { readFileSync } from 'fs'
import { app } from 'electron'
import log from 'electron-log'
// appRouter = router({ ...existing, onboarding: makeOnboardingRouter({
//   sticker: { toSvg: (o) => bwipjs.toSVG(o) },
//   logs: {
//     logFiles: () => { const f = log.transports.file.getFile?.(); return f ? [f.path] : [] },
//     readFile: (p) => readFileSync(p, 'utf8'),
//     appVersion: () => app.getVersion(),
//   },
// }) })
```

Append to `src/renderer/i18n/ar.ts` (append-only):

```ts
onboarding: {
  wizardTitle: 'أهلًا بيك في يومية — 4 خطوات وتبدأ',
  stepShop: 'المحل',
  stepDrawer: 'الخزنة',
  stepItems: 'الأصناف',
  stepPrinter: 'الطابعة',
  shopName: 'اسم المحل',
  openingDrawer: 'كام في الدرج دلوقتي؟',
  addItem: 'ضيف صنف',
  itemName: 'اسم الصنف',
  itemPrice: 'سعر البيع',
  back: 'رجوع',
  next: 'التالي',
  finish: 'ابدأ الشغل',
  helpTitle: 'شرح سريع',
  helpMissing: 'لسه مفيش فيديو للشاشة دي',
  sendWhatsapp: 'ابعتلنا على واتساب',
  stickers: 'طباعة ستيكرات الباركود',
  printGuide: 'اطبع الدليل',
  sendLogs: 'ابعت اللوجز واتساب',
},
```

- [ ] **Step 5: Run them — expect PASS.** Run: `npx vitest run tests/main/services/onboarding/sticker.test.ts tests/main/routers/onboarding.test.ts && npx tsc -p tsconfig.node.json --noEmit && npx tsc -p tsconfig.web.json --noEmit` — Expected: PASS (6 tests green) and a clean typecheck.

- [ ] **Step 6: Commit**: `git add -A && git commit -m "feat: onboarding router with stickers, logs, printable guide"`

---

### Task V4.4.3: First-run wizard + F1 help overlay (renderer)

**Files:**
- Create: `src/renderer/screens/onboarding/FirstRunWizard.tsx`, `src/renderer/screens/onboarding/HelpOverlay.tsx`, `src/renderer/stores/onboarding.ts`
- Test: `tests/renderer/screens/onboarding/FirstRunWizard.test.tsx`, `tests/renderer/screens/onboarding/HelpOverlay.test.tsx`

**Interfaces:**
- Consumes (Plan 0): `Button`, `Input`, `Badge`, `EmptyState` from `src/renderer/components`; `t` and `parseMoney` from `src/renderer/i18n` (the renderer i18n re-export — renderer code NEVER imports `parseMoney` from `../../../main/lib/money`); the tRPC client (`trpc.settings.setShop`, `trpc.cash.deposit`, `trpc.inventory.createItem`, `trpc.onboarding.completeFirstRun`). Consumes the `onboarding.*` i18n keys (V4.4.2) and the help-overlay visual spec (V4.4.1).
- **Frozen-seam dependency — `cash.deposit` writes `type='opening_deposit'`** (Plan 0 Cross-Plan Seam Contract: "the only deposit-like movement type, so the opening balance is attributable at day-close"). The wizard's opening-drawer step calls `trpc.cash.deposit({ amount })`; it relies on Plan 1's `cash.deposit` recording an `opening_deposit` cash movement so the seeded balance is counted at the first day-close. **Note (post sell-anytime rework):** `close.getExpected()`'s `opening` field is the PRIOR session's counted amount (0 on a fresh DB), so the seeded deposit appears in the `expected` total and the `breakdown.in` (cash-in) — NOT in `opening`. The wizard owns none of that write — it only depends on the frozen `opening_deposit` type.
- **`createItem` shape** comes from Plan 1's frozen `ItemInput` (the manifest's `inventory.createItem(ItemInput)→{id}`), consumed by the renderer as `RouterInputs['inventory']['createItem']` (`RouterInputs = inferRouterInputs<AppRouter>`, re-exported from `src/renderer/lib/trpc.ts` per the renderer↔main boundary). The wizard passes the real required fields (`name`, `price` in قرش, `unit`) with NO `as any` cast — see Step 4. **`ItemInput` has NO `type` field** (the router hardcodes `type='simple'` internally — schema `items.type` defaults to `'simple'`), so the wizard must NOT send `type`; doing so is a TS excess-property error against the annotated type. (If Plan 1's `ItemInput` later marks more fields required, this line is a typecheck error at the wizard, which is the intended early signal — not a silent cast.)
- Produces: `FirstRunWizard` (4 steps: shop name → opening drawer → top items → printer; only step 1 required; "ابدأ الشغل" on the last step writes shop, opening deposit, items, then calls `completeFirstRun`); `HelpOverlay` (F1-triggered video overlay; renders the bundled clip for `screenKey` or an `EmptyState` fallback; Esc/close dismiss).

- [ ] **Step 1: Write the failing wizard test**

```tsx
// @vitest-environment jsdom
// tests/renderer/screens/onboarding/FirstRunWizard.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

const setShop = vi.fn().mockResolvedValue(undefined)
const deposit = vi.fn().mockResolvedValue({ id: 1 })
const createItem = vi.fn().mockResolvedValue({ id: 1 })
const complete = vi.fn().mockResolvedValue({ done: true })
vi.mock('../../../../src/renderer/lib/trpc', () => ({
  trpc: {
    settings: { setShop: { useMutation: () => ({ mutateAsync: setShop }) } },
    cash: { deposit: { useMutation: () => ({ mutateAsync: deposit }) } },
    inventory: { createItem: { useMutation: () => ({ mutateAsync: createItem }) } },
    onboarding: { completeFirstRun: { useMutation: () => ({ mutateAsync: complete }) } },
  },
}))

import { FirstRunWizard } from '../../../../src/renderer/screens/onboarding/FirstRunWizard'

it('walks all four steps and persists shop + opening drawer + completes', async () => {
  render(<FirstRunWizard onDone={() => {}} />)
  expect(screen.getByText('أهلًا بيك في يومية — 4 خطوات وتبدأ')).toBeTruthy()

  fireEvent.change(screen.getByLabelText('اسم المحل'), { target: { value: 'محل الحاج سامي' } })
  fireEvent.click(screen.getByText('التالي')) // -> drawer

  fireEvent.change(screen.getByLabelText('كام في الدرج دلوقتي؟'), { target: { value: '500.00' } })
  fireEvent.click(screen.getByText('التالي')) // -> items
  fireEvent.click(screen.getByText('التالي')) // -> printer
  fireEvent.click(screen.getByText('ابدأ الشغل'))

  await waitFor(() => expect(complete).toHaveBeenCalledOnce())
  expect(setShop).toHaveBeenCalledWith({ name: 'محل الحاج سامي' })
  expect(deposit).toHaveBeenCalledWith({ amount: 50000 }) // 500.00 ج.م = 50000 قرش
})

it('blocks advancing past step one without a shop name', () => {
  render(<FirstRunWizard onDone={() => {}} />)
  fireEvent.click(screen.getByText('التالي'))
  // still on step 1: the shop-name field is still present
  expect(screen.getByLabelText('اسم المحل')).toBeTruthy()
})

it('calls createItem with the frozen ItemInput shape (no as-any) when an item is added', async () => {
  render(<FirstRunWizard onDone={() => {}} />)
  fireEvent.change(screen.getByLabelText('اسم المحل'), { target: { value: 'محل' } })
  fireEvent.click(screen.getByText('التالي'))   // -> drawer
  fireEvent.click(screen.getByText('التالي'))   // -> items
  fireEvent.change(screen.getByLabelText('اسم الصنف'), { target: { value: 'عباية' } })
  fireEvent.change(screen.getByLabelText('سعر البيع'), { target: { value: '120.00' } })
  fireEvent.click(screen.getByText('ضيف صنف'))
  fireEvent.click(screen.getByText('التالي'))   // -> printer
  fireEvent.click(screen.getByText('ابدأ الشغل'))
  await waitFor(() => expect(createItem).toHaveBeenCalledOnce())
  // the wizard passes the real required ItemInput fields — price in قرش, unit filled. NOTE: createItem's
  // input has NO `type` field (the router hardcodes type='simple' internally), so the wizard must NOT send it.
  expect(createItem).toHaveBeenCalledWith({ name: 'عباية', price: 12000, unit: 'قطعة' })
})
```

**Opening-drawer movement test** — a separate test file proving the wizard's opening-drawer deposit lands as an `opening_deposit` movement attributable at day-close. This exercises Plan 1's frozen `cash.deposit` seam directly (no UI mock — the wizard's only contract here is "deposit writes `opening_deposit`"):

```ts
// tests/main/services/onboarding/opening-deposit.test.ts
import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../../src/main/db/client'
import { seed } from '../../../../src/main/db/seed'
import { createCaller } from '../../../../src/main/trpc/router'
import { cashMovements } from '../../../../src/main/db/schema'
import { eq } from 'drizzle-orm'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db) })

it('the opening-drawer deposit records an opening_deposit movement attributable at day-close', async () => {
  const caller = createCaller({ db, token: null })
  await caller.cash.deposit({ amount: 50000 }) // 500.00 ج.م — what the wizard sends
  const mv = db.select().from(cashMovements).where(eq(cashMovements.type, 'opening_deposit')).all()
  expect(mv).toHaveLength(1)
  expect(mv[0].amount).toBe(50000)
  // Attributable at day-close: the deposit flows into the EXPECTED drawer total and the cash-in
  // breakdown. NOT `opening` — after the sell-anytime / owner-timed-sessions rework, `opening` is the
  // PRIOR session's counted amount (close.ts: `opening = last ? last.counted : 0`), which is 0 on a
  // fresh DB. The opening_deposit is an inflow of THIS session, so it lands in expected/breakdown.in.
  const expected = await caller.close.getExpected()
  expect(expected.opening).toBe(0)            // no prior close yet
  expect(expected.breakdown.in).toBe(50000)   // counted as a cash inflow
  expect(expected.expected).toBe(50000)       // opening (0) + signed movements (+50000)
})
```

(This consumes Plan 1's `cash.deposit`/`close.getExpected` exactly as frozen — it authors no Plan 1 logic, only verifies the seam the wizard depends on. If executed before Plan 1 ships those routers it is skipped via the integration gate, but the dependency is stated here so the wizard is never wired against an unverified type.)

- [ ] **Step 2: Write the failing help-overlay test**

```tsx
// @vitest-environment jsdom
// tests/renderer/screens/onboarding/HelpOverlay.test.tsx
import { render, screen, fireEvent } from '@testing-library/react'
import { it, expect, vi } from 'vitest'
import { HelpOverlay } from '../../../../src/renderer/screens/onboarding/HelpOverlay'

it('shows a video for a screen that has a clip', () => {
  const { container } = render(<HelpOverlay screenKey="sale" hasVideo onClose={() => {}} />)
  expect(container.querySelector('video')).not.toBeNull()
})

it('falls back to an empty state when no clip exists', () => {
  render(<HelpOverlay screenKey="sale" hasVideo={false} onClose={() => {}} />)
  expect(screen.getByText('لسه مفيش فيديو للشاشة دي')).toBeTruthy()
})

it('closes on Escape', () => {
  const onClose = vi.fn()
  render(<HelpOverlay screenKey="sale" hasVideo onClose={onClose} />)
  fireEvent.keyDown(window, { key: 'Escape' })
  expect(onClose).toHaveBeenCalledOnce()
})
```

- [ ] **Step 3: Run them — expect FAIL.** Run: `npx vitest run tests/renderer/screens/onboarding/FirstRunWizard.test.tsx tests/renderer/screens/onboarding/HelpOverlay.test.tsx` — Expected: FAIL with "Cannot find module .../onboarding/FirstRunWizard".

- [ ] **Step 4: Write the minimal implementations**

```ts
// src/renderer/stores/onboarding.ts
import { create } from 'zustand'

type OnboardingState = { helpOpen: boolean; openHelp: () => void; closeHelp: () => void }
export const useOnboardingStore = create<OnboardingState>((set) => ({
  helpOpen: false,
  openHelp: () => set({ helpOpen: true }),
  closeHelp: () => set({ helpOpen: false }),
}))
```

```tsx
// src/renderer/screens/onboarding/FirstRunWizard.tsx
import { useState } from 'react'
import { t, parseMoney } from '../../i18n' // renderer re-export — renderer code never imports from src/main
import { Button, Input, Badge } from '../../components'
import { trpc, type RouterInputs } from '../../lib/trpc' // RouterInputs = inferRouterInputs<AppRouter>

type Props = { onDone: () => void }

export function FirstRunWizard({ onDone }: Props) {
  const [step, setStep] = useState(0)
  const [shopName, setShopName] = useState('')
  const [drawer, setDrawer] = useState('')
  const [items, setItems] = useState<{ name: string; price: string }[]>([])
  const [itemName, setItemName] = useState('')
  const [itemPrice, setItemPrice] = useState('')

  const setShop = trpc.settings.setShop.useMutation()
  const deposit = trpc.cash.deposit.useMutation()
  const createItem = trpc.inventory.createItem.useMutation()
  const complete = trpc.onboarding.completeFirstRun.useMutation()

  function next() {
    if (step === 0 && shopName.trim() === '') return // step 1 is the only required step
    setStep((s) => Math.min(3, s + 1))
  }

  function addItem() {
    if (itemName.trim() === '') return
    setItems((xs) => [...xs, { name: itemName, price: itemPrice }])
    setItemName(''); setItemPrice('')
  }

  async function finish() {
    await setShop.mutateAsync({ name: shopName })
    if (drawer.trim() !== '') await deposit.mutateAsync({ amount: parseMoney(drawer) })
    for (const it of items) {
      // ItemInput is Plan 1's frozen type (inferred via inferRouterInputs on trpc.inventory.createItem).
      // The wizard supplies the required fields for a simple item — no `as any` cast. createItem's input
      // has NO `type` field (the router hardcodes type='simple'); sending it would be a TS excess-property error.
      const input: RouterInputs['inventory']['createItem'] = {
        name: it.name,
        price: parseMoney(it.price),
        unit: 'قطعة',
      }
      await createItem.mutateAsync(input)
    }
    await complete.mutateAsync()
    onDone()
  }

  return (
    <div role="dialog" aria-label={t('onboarding.wizardTitle')}>
      <h1>{t('onboarding.wizardTitle')}</h1>
      {step === 0 && (
        <Input label={t('onboarding.shopName')} value={shopName} onChange={(e) => setShopName(e.target.value)} />
      )}
      {step === 1 && (
        <Input label={t('onboarding.openingDrawer')} numeric suffix="ج.م" value={drawer} onChange={(e) => setDrawer(e.target.value)} />
      )}
      {step === 2 && (
        <div>
          <Input label={t('onboarding.itemName')} value={itemName} onChange={(e) => setItemName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addItem() }} />
          <Input label={t('onboarding.itemPrice')} numeric suffix="ج.م" value={itemPrice} onChange={(e) => setItemPrice(e.target.value)} />
          <Button variant="secondary" onClick={addItem}>{t('onboarding.addItem')}</Button>
          <div>{items.map((it, i) => <Badge key={i} tone="brand">{it.name}</Badge>)}</div>
        </div>
      )}
      {step === 3 && <p>{t('onboarding.stepPrinter')}</p>}
      <div>
        {step > 0 && <Button variant="secondary" onClick={() => setStep((s) => s - 1)}>{t('onboarding.back')}</Button>}
        {step < 3
          ? <Button variant="primary" onClick={next}>{t('onboarding.next')}</Button>
          : <Button variant="success" onClick={finish}>{t('onboarding.finish')}</Button>}
      </div>
    </div>
  )
}
```

```tsx
// src/renderer/screens/onboarding/HelpOverlay.tsx
import { useEffect } from 'react'
import { t } from '../../i18n'
import { Button, EmptyState } from '../../components'

type Props = { screenKey: string; hasVideo: boolean; onClose: () => void }

export function HelpOverlay({ screenKey, hasVideo, onClose }: Props) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div role="dialog" aria-label={t('onboarding.helpTitle')} style={{ position: 'fixed', inset: 0 }}>
      <div>
        <h2>{t('onboarding.helpTitle')}</h2>
        {hasVideo
          ? <video controls src={`help-videos/${screenKey}.mp4`} />
          : <EmptyState title={t('onboarding.helpMissing')} action={<Button variant="primary">{t('onboarding.sendWhatsapp')}</Button>} />}
        <Button variant="secondary" onClick={onClose}>{t('common.close')}</Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Wire the wizard + F1 overlay into the shell.** Without this BOTH components are dead code — nothing mounts the wizard and no key opens the overlay (`Shell.tsx`'s `useGlobalKeys` handles only F9/closeDay; `main.tsx` has no onboarding hook). In `src/renderer/app/Shell.tsx`:

```tsx
// (a) First-run gate — query onboarding.firstRunState on mount; render the wizard full-screen while !done.
//     On a genuine first run no PIN exists, so the wizard's protected calls pass (see the pre-PIN note).
const [firstRunDone, setFirstRunDone] = React.useState<boolean | null>(null)
React.useEffect(() => {
  let cancelled = false
  ;(async () => {
    try {
      const s = await makeTrpcClient().onboarding.firstRunState.query()
      if (!cancelled) setFirstRunDone(s.done)
    } catch { /* bridge unavailable in test/jsdom */ }
  })()
  return () => { cancelled = true }
}, [])
if (firstRunDone === false) {
  return <div dir="rtl"><FirstRunWizard onDone={() => setFirstRunDone(true)} /></div>
}

// (b) F1 help — add to useGlobalKeys alongside the F9 handler. F1 does NOT collide with the sale
//     screen's type-to-search (that grabs only single letters, e.key.length === 1):
if (e.key === 'F1') { e.preventDefault(); useOnboardingStore.getState().openHelp() }

// (c) render the overlay over the main content when helpOpen:
const helpOpen = useOnboardingStore((s) => s.helpOpen)
const closeHelp = useOnboardingStore((s) => s.closeHelp)
const route = useAppStore((s) => s.route)
// ...inside the shell JSX:
{helpOpen && <HelpOverlay screenKey={route} hasVideo={/* resolve from a bundled videos manifest */ false} onClose={closeHelp} />}
```

**Pre-PIN dependency (note).** The wizard's four procedures (`setShop`/`cash.deposit`/`createItem`/`completeFirstRun`) are PROTECTED but succeed on a genuine first run only because `protectedProcedure` enforces nothing until a PIN exists (`isPinConfigured(db)` is false on a fresh install). The wizard MUST run before any PIN is set; if onboarding is re-entered after a PIN exists, these calls return LOCKED. Keep the first-run gate ahead of PIN setup and do not decouple onboarding completion from the no-PIN state.

- [ ] **Step 6: Run them — expect PASS.** Run: `npx vitest run tests/renderer/screens/onboarding/FirstRunWizard.test.tsx tests/renderer/screens/onboarding/HelpOverlay.test.tsx tests/main/services/onboarding/opening-deposit.test.ts && npx tsc -p tsconfig.node.json --noEmit && npx tsc -p tsconfig.web.json --noEmit` — Expected: PASS (6 renderer tests green incl. the no-`as any` createItem-shape assertion, plus the opening_deposit seam test) and a clean typecheck (the `RouterInputs['inventory']['createItem']` annotation resolves, proving the wizard matches Plan 1's frozen `ItemInput`). The opening-deposit seam test runs once Plan 1's `cash`/`close` routers exist (verified at the Phase-4 integration gate).

- [ ] **Step 7: Commit**: `git add -A && git commit -m "feat: first-run wizard and f1 help overlay"`

---

### Task V4.5: Phase-4 integration gate

**Files:**
- Modify: none (verification only; resolve any registry-append conflicts from merging the four worktrees)
- Test: the full suite

**Interfaces:**
- Consumes: every preceding Task in this plan.
- Produces: a green Phase-4 gate.

- [ ] **Step 1: Reconcile the registry/barrel/i18n appends.** (Branch from `development` — see the Execution-model note in Global Constraints; if the verticals were built in parallel worktrees, merge them here, otherwise this is just a consistency pass.) Confirm `src/main/trpc/router.ts` registers `printing`, `updater`, `onboarding` (append-only, no rewrites) and that `license` is the SAME single registration Plan 1 made — `licenseRouter` was EXTENDED in place, never re-registered. Confirm the three new panels self-register at module scope inside their own panel files and are pulled in by side-effect `import` lines appended to `src/renderer/app/settings/index.ts` (the established `ShopDataPanel`/`PinPanel`/`BackupPanel` pattern — NOT by editing `registry.ts`, which contains no registration calls), so `settingsPanels` carries `PrinterPanel`, `LicensePanel`, `UpdatePanel`. Confirm `src/renderer/app/settings/Shell.tsx`/boot wiring mounts `ActivationScreen` (license gate) and `FirstRunWizard` (first-run gate) ahead of the lock gate — see V4.2.4/V4.4.3. Confirm `src/renderer/i18n/ar.ts` MERGES the new keys into the pre-existing namespaces (`license:` already holds `readOnly`/`trialDaysLeft` — do not duplicate the key) and that `printing.*`/`updater.*`/`onboarding.*` have no duplicate keys.

- [ ] **Step 2: Run the full type + test + lint + build + e2e gate.** This repo uses solution-style project references, so a bare `npx tsc --noEmit` is a NO-OP — both projects must be typechecked explicitly. The native better-sqlite3 binary is ABI-pinned: it must be on the Node ABI for vitest and on the Electron ABI for `build`/e2e (see CLAUDE.md *Commands*). Run, expecting all green:
```bash
npm run rebuild:node                  # flip better-sqlite3 to the Node ABI for the test gate
npx tsc -p tsconfig.node.json --noEmit && npx tsc -p tsconfig.web.json --noEmit
npx vitest run
npx oxlint --config .oxlintrc.json src/renderer
npm run build                         # predev/build flips to the Electron ABI; NSIS package
npm run e2e                           # Playwright smoke on the built app (boot + real tRPC round-trip)
# then re-run the money/flow e2e suites the branch ships, e.g.:
npm run e2e:plan2 && npm run e2e:plan3 && npm run e2e:auth && npm run e2e:sale && npm run e2e:credit
```
Expected: PASS — both tsc projects clean (all new `printing.*`/`license.*`/`updater.*`/`onboarding.*` keys resolve), every Task's vitest tests green, adherence lint runs over the new panels/screens, NSIS build succeeds, and the built app boots with the four new routers reachable over IPC. (The full e2e list lives in CLAUDE.md; run the suites relevant to the merged verticals — at minimum `e2e` smoke.)

- [ ] **Step 3: Confirm the external-ops-gated items are interface-complete (not end-to-end "done").** Verify the license verifies a locally-generated test license fully offline (V4.2.2 covers this) and that the transfer flow imports a reissued file through `activate` (V4.2.4 test) — the real Keygen droplet acceptance check (a license issued from the panel activating on a clean machine, and the external rebind that produces the reissued transfer file, spec §14) is tracked as an external prerequisite and does not block this gate. Verify the updater snapshot-then-install + rollback path is unit-proven (V4.3.1, including the injected-throwing-migrate rollback and the fake-timer schedule) — the real S3/CloudFront staged-update check is the external prerequisite. Verify the print fallback path is unit-proven (V4.1.2) — the real Xprinter 80mm Arabic-and-barcode test page is the external prerequisite. Read-only ENFORCEMENT (sell-stops / view-stays-open at trial end) is Plan 1 V1.5's gate, not re-tested here.

- [ ] **Step 4: Commit**: `git add -A && git commit -m "chore: phase 4 integration gate green"`

---

## Self-Review

**(1) Spec coverage — every Phase-4 Key-behaviour bullet maps to a task:**
- V4.1 Thermal printing: HTML→raster receipt (80mm/58mm) → V4.1.1 (`renderReceiptHtml` width 80/58) + V4.1.3 (invoice→receipt). electron-pos-printer primary + node-thermal-printer fallback → V4.1.2 (`printReceipt` primary→fallback) + V4.1.3 (`buildPrintDeps`). "طباعة تجريبية" test page → V4.1.3 (`testPage`) + V4.1.4 (button). Optional ESC `p` drawer kick → V4.1.1 (`DRAWER_KICK`) + V4.1.2 (passed to fallback). Print failure non-blocking → V4.1.2 (`{ ok: false }`, never rejects) + V4.1.4 (failure toast). Hidden BrowserWindow → V4.1.3 (`rasterPrint` offscreen window). Procedures `printReceipt`/`testPage`/`getPrinters` → V4.1.3.
- V4.2 License/activation: Ed25519 verify of node-locked signed license → V4.2.2 (`verifyLicense`). Fingerprint = node-machine-id PRIMARY with a real `os.networkInterfaces()` MAC + real volume-serial fallback (documented inert when a platform provider is unavailable; machineId remains the sole v1 source) → V4.2.2 (`deriveFingerprint`) + the wiring note in V4.2.3. Activation screen + device code + QR + WhatsApp/distributor flow → V4.2.4 + design pass V4.2.1. Transfer = concrete "import a reissued license file" wired to `activate` (no `deactivate` IPC invented; the external rebind is the documented prerequisite) → V4.2.4 (`LicensePanel` transfer reveals the import field, calls `trpc.license.activate`; tested). Local-only <50ms, no network → V4.2.2 (perf test, pure, no I/O). Consume Plan 1 trial state → V4.2.3: `licenseRouter` is EXTENDED in place on `src/main/services/license/index.ts` (no `routers/license.ts`, no re-registration); `TrialState` kept as Plan 1's superset `{ firstRunAt, daysLeft, expired, clockRolledBack, readOnly }`; `status().mode` DERIVED from `trialState()` (no parallel `computeTrial`, no second `app_meta` read); the signedStore-backed first-run keeps `useAppStore.readOnly` working. Read-only ENFORCEMENT owned by Plan 1 V1.5; Plan 4 verifies only status()/activation transitions (boundary stated in V4.2.3). Keygen droplet external prerequisite → V4.5 Step 3. Procedures `status`/`deviceCode`/`activate`/`trialState` → V4.2.3. Undrawn screen design-first → V4.2.1.
- V4.3 Updater: electron-updater generic provider → V4.3.2 (`buildUpdaterDeps`). Quiet check on launch + every 6h → V4.3.1 (`startSchedule`, with a fake-timer test asserting immediate-then-6h) wired explicitly at app ready in V4.3.2 (`startSchedule(6*60*60*1000)` + `before-quit` disposer). User-chosen install (post-close) → V4.3.2 (`installAfterClose` key) + V4.3.1 (`installNow`). Mandatory pre-install snapshot adapts over Plan 1's two-arg `takeSnapshot(db, destPath)` engine seam (NOT a fork): `snapshotNow: async () => ({ path: takeSnapshot(db, genPreUpdatePath()).path })`, `restoreSnapshot: (p) => restoreSnapshot(livePath, p)`; `installNow` persists the snapshot path to `app_meta.pending_update_snapshot` before quitting (next launch consumes + clears it) → V4.3.1 (`installNow` snapshots first, persists, refuses on failure) + V4.3.2 wiring. Post-update migration runs inside `db.transaction(...)` with an INJECTABLE `migrate` fn and auto-rollback; the rollback test injects a throwing migrate stub (no `process.cwd` mutation) and asserts `restoreSnapshot(snapshotPath)` + `{ ok:false, rolledBack:true }`; a separate test asserts recovery-of-recovery surfaces (restoreSnapshot throws → error propagates, not swallowed) → V4.3.1 (`runPostUpdateMigration`). `updater.check` is a mutation / `status` a query — matches the frozen manifest, panel `useMutation`/`useQuery` split aligned (V4.3.2 note). S3/CloudFront external prerequisite → V4.5 Step 3. Procedures `check`/`status` → V4.3.2.
- V4.4 Onboarding & support: 4-step first-run wizard (shop→drawer→top items→printer) → V4.4.3. The opening-drawer step calls `trpc.cash.deposit`, which writes `type='opening_deposit'` (Plan 1's frozen seam) so the seeded balance is counted at day-close — stated in V4.4.3's Interfaces and proven by a dedicated `opening-deposit.test.ts` (`cash.deposit` → an `opening_deposit` movement → flows into `close.getExpected().expected`/`breakdown.in`, NOT `.opening`, which post the sell-anytime rework is the prior session's counted). The wizard imports `parseMoney` from the renderer i18n re-export (never from `src/main`), and calls `createItem` with the frozen `RouterInputs['inventory']['createItem']` shape (no `type` field — the router hardcodes `type='simple'`), no `as any` cast — proven by a wizard test asserting the exact typed payload. F1 help overlay (bundled videos) → V4.4.3 + design pass V4.4.1. Barcode sticker generation (bwip-js Code128, gated on abaya confirmation) → V4.4.2 (`generateStickerSheet`, exposed but renderer-gated). One-page printable guide → V4.4.2 (`printGuide`). "Send logs to WhatsApp" (electron-log) → V4.4.2 (`collectLogs`). Undrawn F1 overlay design-first → V4.4.1.
- Tests required by the prompt: license verify/fingerprint/expiry + <50ms → V4.2.2; license status()/activation transitions + transfer → V4.2.3/V4.2.4; updater migration rollback (injected throwing migrate, no cwd mutation) + recovery-of-recovery + fake-timer schedule → V4.3.1; print-fallback path → V4.1.2; first-run wizard flow + opening_deposit seam + typed createItem → V4.4.3. All present.
- Drawer correction modal: BELONGS to Plan 1 V1.3 — NOT built here; flagged as out-of-scope for this plan in the prompt and left to Plan 1.

**(2) Placeholder scan:** No TBD/TODO/"add validation"/"similar to". Every code step shows full failing-test code and full implementation code. Repeated rather than cross-referenced (e.g. each test re-declares its `deps` factory). External-ops items are explicitly interface-complete with the end-to-end check deferred — not a placeholder, a stated boundary.

**(3) Type consistency:** Procedure names match the FROZEN MATRIX exactly — printing `printReceipt({invoiceId})`/`testPage()`/`getPrinters()`; license `status()`/`deviceCode()`/`activate({licenseFile})`/`trialState()`; updater `check()`/`status()`. i18n namespaces `printing.*`/`license.*`/`updater.*` + the support `onboarding.*` namespace (no frozen procedure renamed/invented). Consumes Plan 0 verbatim: `router`/`publicProcedure`/`protectedProcedure`/`appError(code,messageKey,details?)`/`createCaller(ctx)`/`Ctx={db,token}`, the schema tables (`settings`,`invoices`,`invoiceLines`,`items`,`variants`,`appMeta`), `runMigrations`/`getSchemaVersion`/`setSchemaVersion`, `formatMoney`/`parseMoney`/`formatDateTime`/`now`, `registerSettingsPanel`. Consumes Plan 1 by injection/adaptation without redefining: the updater binds Plan 1's two-arg backup ENGINE seam at the wiring site — `snapshotNow: async () => ({ path: takeSnapshot(db, genPreUpdatePath()).path })`, `restoreSnapshot: (p) => restoreSnapshot(livePath, p)` — and persists the pre-update snapshot path to `app_meta.pending_update_snapshot`; it never forks backup; the license EXTENDS Plan 1's `licenseRouter` **const** in place (there is NO `makeLicenseRouter` factory — the new license-verify deps are injected via a `__setLicenseDeps` module setter mirroring `__setSignedStore`; `status().mode` is derived from Plan 1's `trialState()`, keeping the `TrialState` superset and the signedStore-backed first-run); the wizard depends on Plan 1's `cash.deposit` writing `opening_deposit` and on the frozen `ItemInput` (which has NO `type` field). Money is integer قرش on every IPC field and every component prop (e.g. wizard `parseMoney('500.00') = 50000`, receipt money formatted via `formatMoney`). Append-only discipline: all shared-file edits are additive — the `trpc/router.ts` barrel gains `printing`/`updater`/`onboarding` keys (license is unchanged, the const merely grows); settings panels self-register at module scope and are activated by side-effect `import` lines appended to `src/renderer/app/settings/index.ts` (NOT by editing `registry.ts`, whose shape is `{ key, titleKey, Component }`); the i18n namespaces are extended and the pre-existing `license:` block (which already holds `readOnly`/`trialDaysLeft`) is MERGED into, never re-opened; the shell is wired (license + first-run gates ahead of the lock gate, F1 handler) so the new full-screen surfaces are not dead code; nothing touched on Plan 0's migration.

**(4) Cross-plan + per-plan review fixes applied (Round 2):**
1. License — no `routers/license.ts`, no re-registration; `licenseRouter` EXTENDED in place on `src/main/services/license/index.ts` with `status()`/`deviceCode()`/`activate()`; `TrialState` kept as Plan 1's superset; `status().mode` derived from `trialState()` (no parallel `computeTrial`); signedStore-backed first-run preserved so `useAppStore.readOnly` keeps working (V4.2.3).
2. Updater deps — wrapped at the wiring site (`snapshotNow` adapts `takeSnapshot`; `restoreSnapshot` injected directly), backup not forked; `runPostUpdateMigration(db, snapshotPath, { migrate })` takes an injectable `migrate`, runs it **directly** (NOT inside `db.transaction(...)` — the real drizzle `migrate()` already opens its own per-file txn and better-sqlite3 forbids nesting; rollback rests on the file-level snapshot restore), restores + returns `{ ok:false, rolledBack:true }` on failure (V4.3.1).
3. Rollback test — no `process.cwd` mutation; injects a throwing `migrate` stub, asserts `restoreSnapshot` called with the snapshot path and `{ ok:false, rolledBack:true }`; a separate test asserts recovery-of-recovery surfaces (restoreSnapshot throws → propagates) (V4.3.1).
4. `cash.deposit` writes `opening_deposit` — stated in the wizard's Interfaces; a test asserts the opening-drawer deposit produces an `opening_deposit` movement attributable at day-close (V4.4.3).
5. Transfer — concrete "import a reissued license file" wired to `activate` (no `deactivate` IPC invented; external rebind is the documented Keygen prerequisite, spec §14), with a test that the button reveals the import field and activates the file (V4.2.4).
6. Updater schedule — explicit wiring step calling `startSchedule(6*60*60*1000)` at app ready + `before-quit` disposer (V4.3.2), and a fake-timer test asserting an immediate launch check then a 6h repeat (V4.3.1).
7. `updater.check` mutation / `status` query — recorded in the manifest; panel `useMutation`/`useQuery` split kept and the alignment noted (V4.3.2).
8. `printing.readShop` — reads the frozen settings shape `settings['shop'] = JSON.stringify({ name, phone?, address?, taxId?, commercialReg? })` via the shared accessor; dependency noted in the Interfaces block (V4.1.3).
9. `FirstRunWizard` imports `parseMoney` from the renderer i18n re-export, not from `../../../main/lib/money` (V4.4.3).
10. `createItem` — resolved against the frozen `RouterInputs['inventory']['createItem']`, real required fields passed with no `as any`; a wizard test asserts the exact typed payload (V4.4.3).
11. Fingerprint — real `os.networkInterfaces()` MAC source + real volume-serial provider wired in the barrel; documented that machineId is the sole v1 source and the MAC/volume fallback is intentionally inert when a platform provider is unavailable (V4.2.3).
12. Coverage boundary — read-only ENFORCEMENT belongs to Plan 1 V1.5 (the trial seam); Plan 4 verifies only license status()/activation transitions; ownership made explicit (V4.2.3 boundary note, V4.5 Step 3).

**(5) Reconciliation to the live code (Round 3, 2026-06-30) — applied after auditing the plan against `development` (Plans 1–3 + post-Plan-3 fixes; "code is truth"):**
1. **Branch/execution model** — branch from `development`, not `yomeya-kernel`; parallel worktrees optional; append-only discipline retained (Global Constraints).
2. **Typecheck** — every task replaces the no-op `npx tsc --noEmit` with the two-project `tsc -p tsconfig.node.json && tsc -p tsconfig.web.json`; V4.5 also adds the Node↔Electron ABI flips and the e2e suite.
3. **Settings registry** — the real shape is `{ key, titleKey, Component }` and panels self-register in their own module + a side-effect `import` in `app/settings/index.ts` (NOT by editing `registry.ts`); fixed in V4.1.4/V4.2.4/V4.3.2.
4. **License (highest-risk)** — there is NO `makeLicenseRouter` factory / `LicenseDeps` type; `licenseRouter` is a plain const with module-level `SIGNED`/`__setSignedStore`. V4.2.3 rewritten to append to the const and inject verify-deps via a new `__setLicenseDeps`; the router test rewritten accordingly (anchors `first_run_at` relative to `Date.now()` since the router is now-non-injectable). The `license:` i18n block is MERGED (it already holds `readOnly`/`trialDaysLeft`), not re-opened.
5. **Shell wiring** — `ActivationScreen` (license `readonly`/clock-rollback gate) and `FirstRunWizard` (`firstRunState().done` gate) + the F1→`HelpOverlay` handler are now explicitly mounted into `Shell.tsx` ahead of the lock gate (V4.2.4 Step 4, V4.4.3 Step 5); `setReadOnly` now tracks `license.status().mode==='readonly'` so an activated owner isn't blocked past day 30; `tickLastSeen` wiring noted so the clock-rollback state can fire.
6. **Printing** — `printReceipt` made **public** (selling is public under sell-anytime, so reprint must be too); `invoiceToReceipt` now resolves item/variant names (real sale lines strip `description`).
7. **Updater** — `electron-updater` added as a dependency; `takeSnapshot` imported from `../services/backup/snapshot` (not re-exported by the barrel); the post-update migration no longer double-wraps the txn; "after the close" copy softened (no daily-close gating exists anymore).
8. **Onboarding** — `createItem` no longer sends a non-existent `type` field; the opening-deposit test asserts `expected`/`breakdown.in` (not `.opening`, which the sell-anytime rework redefined as the prior session's counted); `bwip-js`/`electron-log` added as deps with ESM imports (not `require`); pre-PIN dependency of the wizard's protected calls documented.
