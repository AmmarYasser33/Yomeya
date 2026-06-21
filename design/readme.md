# يومية — Yomeya Design System

> **دفتر صاحب المحل — بس بيحسب لوحده، وعمره ما بيضيع.**
> The shopkeeper's ledger — that does the math itself, and never gets lost.

Yomeya is an **Arabic-first, fully-offline desktop POS & simple bookkeeping app** for small Egyptian retail shops (Electron on Windows, single owner-operator). This design system encodes its look, voice, and building blocks so any new screen, slide, or asset feels like the same trustworthy piece of equipment.

The product is deliberately small: it **sells, tracks stock, keeps the debt books (customers & suppliers), records expenses, closes the day, and tells the owner if they made money.** Everything else is intentionally deferred. The design must protect that calm.

---

## Sources

This system was built from a single source of truth — no codebase or Figma was provided:

- **`yomeya-product-plan.md`** — the full product & operations plan (v0.3, June 2026). Personas, the 9-screen map, the sale/purchase/day-close flows, the simplified-accounting translation dictionary, microcopy, and all 22 settled decisions (ق-1 … ق-22) live there. Read it before extending this system.
- **Fonts** (uploaded, copied into `assets/fonts/`): **Cairo** (primary UI) and **IBM Plex Sans Arabic** (secondary / numeric data) — both real brand fonts, no substitutions.
- Brand direction notes supplied with the brief (audience "Hag Sami", color semantics, keyboard-first, RTL).

Methodology reference cited by the plan: [agency-agents](https://github.com/msitarzewski/agency-agents). Tax context: [eta.gov.eg](https://www.eta.gov.eg) (hotline 16395). These are stored for the reader; the system does not assume access.

---

## The persona we design for

**"الحاج سامي" — 48, houseware shop in Faisal.** Open 10am–11pm, works the counter himself, not a computer person, 30+ names in his paper debt book. Success to him: _"أقفل يومي في 5 دقايق وأنا متطمّن"_ (close my day in 5 minutes, reassured). His biggest fear: _"لو الجهاز باظ، حساباتي تروح فين؟"_ (if the machine dies, where do my accounts go?).

**The rule:** the design answers to Hag Sami. If he can use a screen without explanation, the tech-savvy secondary persona (Mostafa) will fly. Every decision is tested against: _does this make day one easier or harder?_

---

## CONTENT FUNDAMENTALS — how Yomeya talks

The voice is the product. It is **Egyptian colloquial Arabic (مصري)**, warm, reassuring, and **completely free of accounting jargon**. The screen speaks the shopkeeper's own language; correct double-entry bookkeeping happens silently underneath.

**Voice principles**

- **Shop language, never ledger language.** Use the translation dictionary, always:
  | Say (UI) | Never say | Meaning |
  |---|---|---|
  | الدرج / الخزنة | حساب النقدية | cash account |
  | ليك عند فلان | مدين / ذمم مدينة | accounts receivable |
  | عليك لفلان | دائن / ذمم دائنة | accounts payable |
  | تمن البضاعة | تكلفة البضاعة المباعة | COGS |
  | سحب شخصي | مسحوبات المالك | owner's draw |
  | العجز / الزيادة | فروق نقدية | cash over/short |
- **Talk TO the owner, like a trusted helper.** Second person, familiar: _"استلمت كام؟"_, _"بعت «شاي» 6 مرات النهارده — تحب نسجله كصنف؟"_. Never corporate "the user".
- **Reassure, don't alarm.** Warnings are gentle and non-blocking: _"بتبيع بأقل من تمنها"_ (you're selling below cost) — a nudge, not a stop sign. Errors are stated plainly with the fix.
- **Screen = one question.** Every screen answers ONE clear question in the owner's head (البيع → "عايز أبيع دلوقتي"؛ التقارير → "كسبان ولا خسران؟"). Titles and empty states echo that question.
- **Numbers speak Latin.** Digits are 0-9 with thousands separators and the currency suffix **after** the number: `1,234.50 ج.م`. This is the real Egyptian counter standard.
- **Blame-free.** Cash shortfalls, returns, below-cost sales — all recorded without scolding. _"تسجيل الفرق ... من غير لوم."_

**Casing & punctuation:** Arabic has no case. Keep labels short and verb-first where it's an action (سدّد، ادفع له، تقفيل اليومية). F-keys are shown inline on primary buttons: `كاش F2`, `آجل F3`. Use Arabic guillemets «» for product/proper names («يومية»، «شاي العروسة»).

**Emoji:** Used **sparingly and only functionally** in operational status, never decoratively — the backup pill reads `✅ آخر نسخة: النهارده 10:42م`. Treat ✅ as a status glyph, not a brand element. No emoji in buttons, titles, or marketing copy.

**Empty states:** exactly one reassuring sentence + one clear CTA. Day one is the battle.

---

## VISUAL FOUNDATIONS

The north star: **a paper ledger that does the math itself.** Calm, solid, warm. No startup gradients, no glassmorphism, no decorative noise, no illustration-heavy screens.

**Color** — warm, paper-like, and _strictly_ semantic.

- Background is a warm off-white "page" (`--paper-100` `#F7F1E6`); cards are clean white sitting on it. Neutrals are warm (browned grays), never cold blue-grays.
- **GREEN = money in / success. RED = money out / overdue debt (>30 days) / destructive. AMBER = non-blocking warning.** These three are never used decoratively — color _is_ meaning, so the owner reads the screen without thinking.
- **Brand accent is "ink indigo"** (`--indigo-700` `#2C376B`) — chosen to be clearly distinct from semantic green/red, and to evoke the blue-black ink of a pen on a ledger page. It anchors the sidebar, headers, and primary (non-money) actions.
- Everything targets WCAG AA at 16px. No gray-on-gray.

**Type** — Cairo for UI, IBM Plex Sans Arabic for dense numeric data. Base **16px floor** (audience is 40-60 in uneven shop light). **Money is the hero:** the running invoice total is `--text-4xl` (56px) so it reads from two meters; the counted-cash figure at day-close goes larger still. All money and quantities use **tabular, lining figures**, forced LTR so columns align and numbers never reshape in RTL.

**Spacing & layout** — 8px grid. Fixed **right-side** sidebar (264px, RTL) with exactly 9 items, each **icon + Arabic label (never icon-only)**. Top bar 64px carries the live drawer balance and backup pill. Controls are large: inputs/buttons 48px, primary payment actions 56px, quick-grid & F-key tiles 64px — comfortable for 40+ hands and eventual touch. Min window 1366×768.

**Backgrounds** — flat warm paper. **No gradients, no photographic backgrounds, no patterns or textures, no blur/transparency effects.** Depth comes only from soft shadows and hairline borders. The one permitted "texture" is the subtle row-stripe on dense tables.

**Borders, radii, cards** — hairline warm borders (`--border-subtle`/`--border-default`). Radii are soft but never pill-shaped on containers: 10px default control/card, 14px large cards/modals; `--radius-full` is reserved for status pills and avatars only. A card = white surface + hairline border + soft shadow (`--shadow-sm`/`--shadow-md`). The **current invoice row** is highlighted with a light indigo wash + a 2px leading accent border, not a heavy fill.

**Shadows** — soft and **warm-tinted** (toward ink, never pure black), low spread, so cards feel like paper lifted off a desk rather than floating glass. Modals get a deeper `--shadow-modal`. Inputs and the counted-cash field use a faint inset shadow (sunken paper).

**Motion** — calm and quick: 120–260ms, standard ease, **no bounce, no spring, no infinite loops.** Fades and small slides only. Respects `prefers-reduced-motion`. Hover = slightly darker fill or a subtle wash; press = a touch darker + 1px nudge down (no shrink-scale gimmicks). Focus is a clear 3px indigo ring (keyboard-first product — focus must always be obvious).

**Imagery vibe** — there is almost none by design. When product/marketing imagery is needed it should be warm-toned, plain, and honest (a real counter, real goods) — never cool, glossy, or stocky. Prefer the wordmark and clean type over imagery.

---

## ICONOGRAPHY

- **Icons always pair with an Arabic label — never icon-only**, anywhere in the UI (decision ق, design rule). Icons are recognition aids, not the control itself.
- **Set: [Lucide](https://lucide.dev)** — bundled as the **`lucide-react`** npm package, imported per-icon (tree-shaken). **No CDN** — the app is fully offline with a strict CSP (`default-src 'self'`, TECH §3), so all icon assets ship inside the app. Lucide is an open-source line set with a calm, even **~1.75–2px stroke**, rounded joins — it reads as honest "equipment", matching the ledger feel without ornament. _This is a substitution flagged for review:_ the product plan never named an icon set, so Lucide was chosen as the closest fit to the brand's calm line style. Swap freely if the team prefers another bundled line set of the same weight (never CDN).
- Icons inherit `currentColor` and follow the **strict color semantics** when they sit on money (green in / red out / amber warning); otherwise they are ink/`--text-muted`. Default icon size 20–24px inside controls, 28px in the sidebar.
- **Unicode/emoji as icons:** avoided, with ONE sanctioned exception — the ✅ in the backup status pill, treated as an operational status glyph. The currency suffix `ج.م` is text, never an icon.
- **Brand mark:** `assets/logo/yomeya-mark.svg` — a geometric "daily ledger page with a dog-eared corner and a bold total line". Monochrome, uses `currentColor` so it recolors to ink indigo (default), white-on-brand, or a single semantic color. See the Brand cards. No other illustrations exist; **do not hand-draw new ones** — request real assets instead.

---

## Index / manifest

**Root**

- `styles.css` — global entry point (consumers link this one file). `@import`s only.
- `readme.md` — this guide.
- `SKILL.md` — Agent-Skills-compatible entry for downloading this system into Claude Code.

**`tokens/`** — CSS custom properties, each `@import`ed by `styles.css`:

- `fonts.css` (@font-face, Cairo + IBM Plex Sans Arabic) · `colors.css` (warm paper + strict semantics) · `typography.css` (scale, families, `.yomeya-num`) · `spacing.css` (8px grid, radii, control heights, layout) · `elevation.css` (warm shadows, motion) · `base.css` (RTL reset).

**`assets/`** — `fonts/` (12 ttf) · `logo/yomeya-mark.svg`.

**`guidelines/`** — foundation specimen cards (Type, Colors, Spacing, Brand) shown in the Design System tab.

**`components/`** — reusable React primitives, grouped by concern. Read each component's `.prompt.md` for usage. Compose these in cards & UI kits via `window.YomeyaDesignSystem_0000dd` — do not re-implement them.

- `buttons/` — **Button** (primary / secondary / ghost / success / danger; sizes; F-key badge; leading icon).
- `forms/` — **Input** (label, hint, error, numeric, suffix), **SearchBarcodeInput** (the combined search + barcode field).
- `data-display/` — **MoneyAmount** (tabular, semantic, currency suffix), **Badge** + **DebtAgeBadge** (status pills, >30d overdue), **StatCard** (report number).
- `feedback/` — **Toast** (non-blocking, semantic), **EmptyState** (one sentence + one CTA), **BackupPill** (✅ آخر نسخة).
- `pos/` — the domain primitives: **InvoiceTable** (dense, current-row highlight), **TotalPanel** (the 56px hero total), **QuickGrid** (top-12 item tiles), **VariantPicker** (size×color stock grid), **LedgerCard** (customer/supplier balance + aging + action), **PaymentModal** (استلمت كام؟ + change calc).

**`ui_kits/yomeya-pos/`** — high-fidelity click-through recreation of the desktop app: **all 9 screens** (sale with payment flow, inventory with variant grids, customer & supplier ledgers, expenses quick-entry, drawer movements, the 3-step day-close ritual, the six reports, and settings/backup) — one JSX file per screen, routed from `index.html`, F9 jumps to day-close from anywhere.

When extending: read the product plan first, author against the **semantic tokens** (not raw color scales), keep the voice Egyptian and jargon-free, and never break the three color meanings.
