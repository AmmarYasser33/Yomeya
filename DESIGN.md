# Yomeya («يومية») — Design Document

> **دفتر صاحب المحل — بس بيحسب لوحده، وعمره ما بيضيع.**
> The shopkeeper's ledger — that does the math itself, and never gets lost.

This is the canonical brand + design reference for Yomeya. All design-system source (tokens, components, specimen cards, the click-through UI kit, fonts, logo) is preserved under `design/`. Every path in this document is repo-relative.

The canonical product plan is `yomeya-product-plan.md` at the repo root. It is **newer** than the copy the design system was originally built from — it adds decision **ق-23** on inventory shrinkage. Read it before extending anything here.

---

## Using This During Implementation

When we build the real app, three things tell us what to build — and they are **ranked**. On any cross-domain conflict, the higher one wins; within their own domains (behaviour vs. visual/voice/API) #1 and #2 are each authoritative.

1. **`yomeya-product-plan.md`** (repo root) — what the flows must **DO**: the settled decisions ق-1…ق-23. This is the **behaviour authority**.
2. **`DESIGN.md`** (this file) — look & feel, design tokens, the Egyptian-Arabic voice, component APIs, and the keyboard map. This is the **visual / voice / API authority, and it is BINDING.**
3. The **`design/`** prototype + the **`design-reference/`** screenshots — ONE illustration of how (1) and (2) meet on a screen. A **disposable reference, not a spec.**

**Precedence:** on any conflict, (1) and (2) override (3). The prototype is **reference, not gospel.**

### Do not copy the prototype blindly

The prototype was built with throwaway tech — in-browser Babel, CDN React, a single `window` global — and it **fakes its behaviour**: any-4-digit unlock, a hardcoded sample catalog, no persistence, and no real double-entry underneath. It is silent or simply wrong in exactly the areas the product review flagged as underspecified: **returns** (invoice-less / supplier / credit-sale), **quick-sale COGS = 0**, and the **correction flows for manual drawer movements**. In those areas, divergence is **required** — design the real behaviour from the product plan, not from the prototype.

### The implementation workflow for a real screen

1. **Reproduce the look, voice, and tokens faithfully** — `DESIGN.md` is binding. Same colors, type, spacing, components, Arabic strings, keyboard map.
2. **Re-derive behaviour, flow, and state** from `yomeya-product-plan.md` to fit the real data layer — do **not** transcribe the prototype's faked logic.
3. **Verify the built screen visually** against the matching `design-reference/` screenshot before considering it done. Treat the screenshot as a target for layout/voice fidelity — never as the source of colours or values (those come from this doc).

### Lifecycle of `design/`

`design/` is **build-time reference, not shipped code.** As the real app takes shape:

- **Migrate the durable pieces in:** the fonts (`design/assets/fonts/`), the logo (`design/assets/logo/yomeya-mark.svg`) and its baked-ink variant (`design/assets/logo/yomeya-mark-ink.svg`), the app/favicon icon set (`design/assets/icons/`), the token CSS (`design/tokens/` + `design/styles.css`), and the adherence lint (`design/_adherence.oxlintrc.json`, after fixing its non-existent `index.js` import target — see §7).
- **Delete the reference per-screen:** the component source, the prototype, and the specimen cards are removed once the real screen they describe is built and verified.
- **Commit before deleting**, so everything stays recoverable from git history.
- **`design-reference/` survives the deletion** — the committed screenshot set is the frozen visual record and is kept.

---

## 1. What Yomeya Is & Who We Design For

Yomeya is an **Arabic-first, fully-offline desktop POS & simple-bookkeeping app** for small Egyptian retail shops — Electron on Windows, RTL, single owner-operator. The product is deliberately small: it **sells, tracks stock, keeps the debt books (customers & suppliers), records expenses, closes the day, and tells the owner if they made money.** Everything else is intentionally deferred. The design must protect that calm.

### The north star

**A paper ledger that does the math itself.** Calm, solid, warm. No startup gradients, no glassmorphism, no decorative noise, no illustration-heavy screens.

### The persona: Hag Sami

**«الحاج سامي»** — 48, houseware shop in Faisal. Open 10am–11pm, works the counter himself, not a computer person, 30+ names in his paper debt book.

- **Success to him:** _"أقفل يومي في 5 دقايق وأنا متطمّن"_ (close my day in 5 minutes, reassured).
- **His biggest fear:** _"لو الجهاز باظ، حساباتي تروح فين؟"_ (if the machine dies, where do my accounts go?).

### The calm rule

The design answers to Hag Sami. If he can use a screen without explanation, the tech-savvy secondary persona (Mostafa) will fly. Every decision is tested against: _does this make day one easier or harder?_

---

## 2. Voice & Content

The voice **is** the product. It is **Egyptian colloquial Arabic (مصري)**, warm, reassuring, and **completely free of accounting jargon**. The screen speaks the shopkeeper's own language; correct double-entry bookkeeping happens silently underneath.

### Voice principles

1. **Shop language, never ledger language.** Use the translation dictionary below, always.
2. **Talk TO the owner, like a trusted helper.** Second person, familiar: _"استلمت كام؟"_, _"بعت «شاي» 6 مرات النهارده — تحب نسجله كصنف؟"_. Never corporate "the user".
3. **Reassure, don't alarm.** Warnings are gentle and non-blocking: _"بتبيع بأقل من تمنها"_ (you're selling below cost) — a nudge, not a stop sign. Errors are stated plainly with the fix.
4. **Screen = one question.** Every screen answers ONE clear question in the owner's head: البيع → _"عايز أبيع دلوقتي"_؛ التقارير → _"كسبان ولا خسران؟"_. Titles and empty states echo that question.
5. **Numbers speak Latin.** Digits are 0–9 with thousands separators and the currency suffix **after** the number: `1,234.50 ج.م`. This is the real Egyptian counter standard.
6. **Blame-free.** Cash shortfalls, returns, below-cost sales — all recorded without scolding. _"تسجيل الفرق ... من غير لوم."_

### Translation dictionary (complete — UI must use the left column)

| Say (UI)        | Never say             | Meaning             |
| --------------- | --------------------- | ------------------- |
| الدرج / الخزنة  | حساب النقدية          | cash account        |
| ليك عند فلان    | مدين / ذمم مدينة      | accounts receivable |
| عليك لفلان      | دائن / ذمم دائنة      | accounts payable    |
| تمن البضاعة     | تكلفة البضاعة المباعة | COGS                |
| ربح البضاعة     | مجمل الربح            | gross profit        |
| الصافي بعد المصاريف | صافي الربح        | net profit          |
| سحب شخصي        | مسحوبات المالك        | owner's draw        |
| العجز / الزيادة | فروق نقدية            | cash over/short     |

### Microcopy rules

- Arabic has no case. Keep labels short and **verb-first where it's an action**: سدّد، ادفع له، تقفيل اليومية.
- F-keys shown inline on primary buttons: `كاش F2`, `آجل F3`.
- Use Arabic guillemets **«»** for product/proper names: «يومية»، «شاي العروسة».
- Currency suffix `ج.م` is text, never an icon.

### Emoji policy

Used **sparingly and only functionally** in operational status, never decoratively. The backup pill reads `✅ آخر نسخة: النهارده 10:42م` — treat **✅** as a status glyph, not a brand element. **No emoji** in buttons, titles, or marketing copy.

### Empty states

Exactly **one reassuring sentence + one clear CTA**. Day one is the battle.

---

## 3. Visual Foundations

### 3.1 Color

Warm, paper-like, and _strictly_ semantic. Background is a warm off-white "page" (`--paper-100` `#F7F1E6`); cards are clean white sitting on it. Neutrals are warm (browned grays), never cold blue-grays. Everything targets WCAG AA at 16px. No gray-on-gray.

**The three color meanings (non-negotiable):**

| Color     | Meaning                                           | Never use for |
| --------- | ------------------------------------------------- | ------------- |
| **GREEN** | money in / success                                | decoration    |
| **RED**   | money out / overdue debt (>30 days) / destructive | decoration    |
| **AMBER** | non-blocking warning                              | decoration    |

Color _is_ meaning — the owner reads the screen without thinking.

**Brand accent is "ink indigo"** (`--indigo-700` `#2C376B`) — clearly distinct from semantic green/red, evoking the blue-black ink of a pen on a ledger page. It anchors the sidebar, headers, and primary (non-money) actions. Full palette tables with hex values are in §4 (Design Tokens).

### 3.2 Typography

- **Cairo** (`--font-ui`) for all UI — headings, buttons, labels, body text. Weights 300–900.
- **IBM Plex Sans Arabic** (`--font-data` / `--font-number`) for dense numeric data and all money/quantity figures. Weights 300–700.
- Both font families live in `design/assets/fonts/` (12 `.ttf` files).
- Base **16px floor** — the audience is 40–60 in uneven shop light. Body text is 18px (`--text-md`).

**Money typography:**

- **Money is the hero.** The running invoice total is `--text-4xl` (**56px**) so it reads from two meters; the counted-cash figure at day-close goes larger still (`--text-5xl`, **72px**).
- All money and quantities use **tabular, lining figures** (`font-variant-numeric: tabular-nums lining-nums`, OpenType `"tnum" 1, "lnum" 1` via `--num-features`), forced **LTR** (`direction: ltr`, `unicode-bidi: isolate`) so columns align and numbers never reshape in RTL. The `.yomeya-num` utility class in `design/tokens/typography.css` applies all of this.
- Format: `1,234.50 ج.م` — Latin digits, 2 decimals, thousands separators, currency suffix after the number.
- Arabic must **not** be letter-spaced; `--tracking-label` (`0.02em`) is for Latin micro-labels only.

### 3.3 Spacing & layout

- **8px grid** with 4px half-steps (`--space-1` = 4px through `--space-12` = 96px).
- Controls are large, deliberately — comfortable for 40+ hands and eventual touch: inputs/buttons **48px** (`--control-md`), primary payment actions **56px** (`--control-lg`), quick-grid & F-key tiles **64px** (`--control-xl`), small controls **40px** (`--control-sm`).
- Fixed **right-side** sidebar (RTL), **264px** (`--sidebar-width`), exactly 9 items, each **icon + Arabic label, never icon-only**.
- Top bar **64px** (`--topbar-height`) carries the live drawer balance and the backup pill.
- Minimum window **1366×768** (`--min-viewport-w` = 1366px); max content width 1440px (`--content-max`).

### 3.4 Backgrounds, borders, radii, cards

- Flat warm paper. **No gradients, no photographic backgrounds, no patterns or textures, no blur/transparency effects.** Depth comes only from soft shadows and hairline borders. The one permitted "texture" is the subtle row-stripe on dense tables (`--row-stripe`).
- Hairline warm borders: `--border-subtle` / `--border-default` (1px default, 2px `--border-width-strong` for current-row/focus emphasis).
- Radii are soft, like a bound ledger — never pill-shaped on containers: **10px** (`--radius-md`) default control/card, **14px** (`--radius-lg`) large cards/modals; `--radius-full` (999px) is reserved for **status pills and avatars only**.
- A card = white surface (`--surface-card`) + hairline border + soft shadow (`--shadow-sm` / `--shadow-md`).
- The **current invoice row** is highlighted with a light indigo wash (`--row-active`) + a leading accent border — not a heavy fill.

### 3.5 Shadows

Soft and **warm-tinted** (base `rgba(40, 32, 20, …)` — toward ink, never pure black), low spread, so cards feel like paper lifted off a desk rather than floating glass. Modals get the deeper `--shadow-modal` (tint `rgba(28, 22, 12, …)`). Inputs and the counted-cash field use a faint inset shadow (`--shadow-inset`, sunken paper).

### 3.6 Motion

Calm and quick: **120–260ms**, standard ease, **no bounce, no spring, no infinite loops.** Fades and small slides only. Respects `prefers-reduced-motion` (all durations drop to `0ms`). Hover = slightly darker fill or a subtle wash; press = a touch darker + 1px nudge down (no shrink-scale gimmicks). Focus is a clear **3px indigo ring** (`--ring-focus`) — keyboard-first product, focus must always be obvious. The feel is "trustworthy equipment."

### 3.7 Iconography

- **Icons always pair with an Arabic label — never icon-only**, anywhere in the UI (hard design rule). Icons are recognition aids, not the control itself.
- **Set: [Lucide](https://lucide.dev)** — bundled as the **`lucide-react` npm package**, imported per-icon (tree-shaken). **No CDN.** The strict offline CSP (`default-src 'self'`, TECH §3) forbids any external host, so all icon assets ship inside the app — we're offline by design. Open-source line set with a calm, even **~1.75–2px stroke**, rounded joins; reads as honest "equipment" matching the ledger feel. _Flagged as a substitution:_ the product plan never named an icon set — swap freely if the team prefers another line set of the same weight, as long as it's bundled (never CDN). (The icons-always-labelled rule is itself a settled decision — readme «decision ق, design rule».)
- Icons inherit `currentColor` and follow the strict color semantics when they sit on money (green in / red out / amber warning); otherwise `--text-muted`. Default sizes 20–24px inside controls, 28px in the sidebar.
- Unicode/emoji as icons: avoided, with the one sanctioned exception of ✅ in the backup pill (§2).

### 3.8 Brand mark & wordmark

- **Mark:** `design/assets/logo/yomeya-mark.svg` — a single-path **"Y" (for Yomeya) drawn as a fountain-pen / nib**: a calligraphy-pen reading of the ledger/writing metaphor (_"a paper ledger that does the math itself"_). One `<path>`, SVG viewBox `541.1 484.6 963.9 1074.4`, `fill="currentColor"` with `fill-rule="evenodd"`, so it recolors to ink indigo (default on paper), white (on brand / reversed), or a single semantic color. Carries `role="img"` and `aria-label="Yomeya mark"`. It is **strictly monochrome with NO opacity/transparency tiers** (this resolves the old §3.4 "no transparency effects" violation) and **survives 1-bit black-on-white** — it prints clean on a thermal receipt. A baked-ink variant filled `#282049` lives at `design/assets/logo/yomeya-mark-ink.svg` for standalone / favicon contexts where `currentColor` would otherwise render black.
- **Wordmark lockup:** mark (52×52px, `color: var(--brand)`) + Arabic «يومية» (Cairo Black 900, 46px) + Latin "YOMEYA" (IBM Plex Sans Arabic, 14px, weight 600, letter-spacing 0.18em, LTR). A compact chip variant (mark 30×30px + «يومية» Cairo 800 24px) on `--brand` background is used for sidebar-collapsed / lock-screen contexts. Specimens: `design/guidelines/brand-mark.card.html`, `design/guidelines/brand-wordmark.card.html`.
- **No other illustrations exist.** Do not hand-draw new ones — request real assets instead.
- **Imagery vibe:** there is almost none by design. When product/marketing imagery is needed it should be warm-toned, plain, and honest (a real counter, real goods) — never cool, glossy, or stocky. Prefer the wordmark and clean type over imagery.

---

## 4. Design Tokens Reference

Global entry point: `design/styles.css` — it contains **only** `@import` lines, in this order: `tokens/fonts.css`, `tokens/colors.css`, `tokens/typography.css`, `tokens/spacing.css`, `tokens/elevation.css`, `tokens/base.css`. Consumers link this one file.

### 4.1 Fonts — `design/tokens/fonts.css`

`@font-face` declarations. All faces: `font-style: normal`, `font-display: swap`, format `truetype`.

**Cairo (primary UI):**

| Weight    | font-weight | File                                      |
| --------- | ----------- | ----------------------------------------- |
| Light     | 300         | `design/assets/fonts/Cairo-Light.ttf`     |
| Regular   | 400         | `design/assets/fonts/Cairo-Regular.ttf`   |
| Medium    | 500         | `design/assets/fonts/Cairo-Medium.ttf`    |
| SemiBold  | 600         | `design/assets/fonts/Cairo-SemiBold.ttf`  |
| Bold      | 700         | `design/assets/fonts/Cairo-Bold.ttf`      |
| ExtraBold | 800         | `design/assets/fonts/Cairo-ExtraBold.ttf` |
| Black     | 900         | `design/assets/fonts/Cairo-Black.ttf`     |

**IBM Plex Sans Arabic (secondary / numeric data):**

| Weight   | font-weight | File                                                 |
| -------- | ----------- | ---------------------------------------------------- |
| Light    | 300         | `design/assets/fonts/IBMPlexSansArabic-Light.ttf`    |
| Regular  | 400         | `design/assets/fonts/IBMPlexSansArabic-Regular.ttf`  |
| Medium   | 500         | `design/assets/fonts/IBMPlexSansArabic-Medium.ttf`   |
| SemiBold | 600         | `design/assets/fonts/IBMPlexSansArabic-SemiBold.ttf` |
| Bold     | 700         | `design/assets/fonts/IBMPlexSansArabic-Bold.ttf`     |

### 4.2 Color — `design/tokens/colors.css`

All defined on `:root`. Authors use the **semantic aliases**, never the raw scales directly.

**Warm paper neutrals (surfaces & borders):**

| Token         | Value     | Purpose                     |
| ------------- | --------- | --------------------------- |
| `--paper-50`  | `#FCFAF4` | Lightest — card wash        |
| `--paper-100` | `#F7F1E6` | App background ("the page") |
| `--paper-200` | `#EFE8D8` | Sunken fills / striped rows |
| `--paper-300` | `#E4DAC6` | Hairline borders            |
| `--paper-400` | `#D3C6AC` | Strong borders / dividers   |

**Warm ink (text) neutrals:**

| Token       | Value     | Purpose                        |
| ----------- | --------- | ------------------------------ |
| `--ink-900` | `#221E18` | Primary text — warm near-black |
| `--ink-700` | `#463F35` | Headings on paper              |
| `--ink-600` | `#6A6052` | Secondary text                 |
| `--ink-500` | `#8C8170` | Muted / captions               |
| `--ink-400` | `#B3A992` | Placeholder                    |
| `--ink-300` | `#CFC6B2` | Disabled text / icon           |
| `--white`   | `#FFFFFF` | Pure white                     |

**Brand: ink indigo:**

| Token          | Value     | Purpose               |
| -------------- | --------- | --------------------- |
| `--indigo-800` | `#232C57` | Active/pressed brand  |
| `--indigo-700` | `#2C376B` | Primary brand         |
| `--indigo-600` | `#3A4684` | Hover / lighter brand |
| `--indigo-500` | `#4D5AA0` | Focus ring color      |
| `--indigo-200` | `#C3C8E2` | Selection background  |
| `--indigo-100` | `#E2E5F2` | Tint background       |
| `--indigo-50`  | `#F0F2F9` | Wash / row highlight  |

**Green — money in / success** (context: يدخل فلوس · بيع كاش، تحصيل دين، إيداع):

| Token         | Value     | Purpose             |
| ------------- | --------- | ------------------- |
| `--green-800` | `#145032` | Darkest green       |
| `--green-700` | `#166A3F` | Text on paper (AA)  |
| `--green-600` | `#1C8049` | Solid fills / icons |
| `--green-500` | `#2C9D5E` | Mid green           |
| `--green-200` | `#B8E0C5` | Border              |
| `--green-100` | `#DCF0E2` | Tint                |
| `--green-50`  | `#EEF8F0` | Wash                |

**Red — money out / overdue / destructive** (context: يخرج فلوس · شراء، مصروف، سحب، دين متأخر، حذف):

| Token       | Value     | Purpose             |
| ----------- | --------- | ------------------- |
| `--red-800` | `#8A271D` | Darkest red         |
| `--red-700` | `#A82E22` | Text on paper (AA)  |
| `--red-600` | `#C0392B` | Solid fills / icons |
| `--red-500` | `#D2503F` | Mid red             |
| `--red-200` | `#F1C7BF` | Border              |
| `--red-100` | `#F8DDD7` | Tint                |
| `--red-50`  | `#FDEEEB` | Wash                |

**Amber — non-blocking warning** (context: تنبيه لطيف · مخزون سالب، بيع تحت التكلفة — informs, never blocks):

| Token         | Value     | Purpose            |
| ------------- | --------- | ------------------ |
| `--amber-800` | `#835107` | Darkest amber      |
| `--amber-700` | `#9C6209` | Text on paper (AA) |
| `--amber-600` | `#C17E12` | Icons / borders    |
| `--amber-500` | `#E0A02E` | Mid amber          |
| `--amber-200` | `#F4DCA6` | Border             |
| `--amber-100` | `#FAEDCB` | Tint               |
| `--amber-50`  | `#FDF7E8` | Wash               |

**Semantic aliases — surfaces & background:**

| Token              | Resolves to         | Purpose             |
| ------------------ | ------------------- | ------------------- |
| `--bg-app`         | `var(--paper-100)`  | Main app background |
| `--surface-card`   | `var(--white)`      | Card surface        |
| `--surface-raised` | `var(--paper-50)`   | Raised surface      |
| `--surface-sunken` | `var(--paper-200)`  | Sunken / input fill |
| `--surface-brand`  | `var(--indigo-700)` | Sidebar, headers    |

**Semantic aliases — text:**

| Token                | Resolves to         | Purpose                     |
| -------------------- | ------------------- | --------------------------- |
| `--text-strong`      | `var(--ink-900)`    | Strongest text              |
| `--text-body`        | `var(--ink-700)`    | Default body text           |
| `--text-muted`       | `var(--ink-600)`    | Secondary text              |
| `--text-subtle`      | `var(--ink-500)`    | Muted / captions            |
| `--text-placeholder` | `var(--ink-400)`    | Input placeholder           |
| `--text-disabled`    | `var(--ink-300)`    | Disabled text               |
| `--text-on-brand`    | `#EEF0F8` (literal) | Text on brand surfaces      |
| `--text-on-color`    | `var(--white)`      | Text on colored backgrounds |

**Semantic aliases — borders:**

| Token              | Resolves to        | Purpose            |
| ------------------ | ------------------ | ------------------ |
| `--border-subtle`  | `var(--paper-300)` | Hairline borders   |
| `--border-default` | `var(--paper-400)` | Standard borders   |
| `--border-strong`  | `var(--ink-300)`   | Emphasized borders |

**Semantic aliases — brand:**

| Token            | Resolves to         | Purpose             |
| ---------------- | ------------------- | ------------------- |
| `--brand`        | `var(--indigo-700)` | Primary brand color |
| `--brand-hover`  | `var(--indigo-600)` | Hovered brand       |
| `--brand-active` | `var(--indigo-800)` | Pressed brand       |
| `--brand-tint`   | `var(--indigo-100)` | Light brand tint    |
| `--brand-wash`   | `var(--indigo-50)`  | Faintest brand wash |

**Semantic aliases — money in (green):**

| Token               | Resolves to        | Purpose              |
| ------------------- | ------------------ | -------------------- |
| `--money-in`        | `var(--green-700)` | Money-in text        |
| `--money-in-solid`  | `var(--green-600)` | Money-in fills/icons |
| `--money-in-tint`   | `var(--green-100)` | Money-in tint bg     |
| `--money-in-wash`   | `var(--green-50)`  | Money-in wash bg     |
| `--money-in-border` | `var(--green-200)` | Money-in borders     |

**Semantic aliases — money out (red):**

| Token                | Resolves to      | Purpose               |
| -------------------- | ---------------- | --------------------- |
| `--money-out`        | `var(--red-700)` | Money-out text        |
| `--money-out-solid`  | `var(--red-600)` | Money-out fills/icons |
| `--money-out-tint`   | `var(--red-100)` | Money-out tint bg     |
| `--money-out-wash`   | `var(--red-50)`  | Money-out wash bg     |
| `--money-out-border` | `var(--red-200)` | Money-out borders     |

**Semantic aliases — warning (amber):**

| Token           | Resolves to        | Purpose             |
| --------------- | ------------------ | ------------------- |
| `--warn`        | `var(--amber-700)` | Warning text        |
| `--warn-solid`  | `var(--amber-600)` | Warning fills/icons |
| `--warn-tint`   | `var(--amber-100)` | Warning tint bg     |
| `--warn-wash`   | `var(--amber-50)`  | Warning wash bg     |
| `--warn-border` | `var(--amber-200)` | Warning borders     |

**Semantic aliases — focus & rows:**

| Token          | Resolves to         | Purpose                              |
| -------------- | ------------------- | ------------------------------------ |
| `--focus-ring` | `var(--indigo-500)` | Keyboard focus ring color            |
| `--row-active` | `var(--indigo-50)`  | Active/current invoice row highlight |
| `--row-stripe` | `var(--paper-50)`   | Alternating table row stripe         |

### 4.3 Typography — `design/tokens/typography.css`

**Families:**

| Token           | Value                                                    | Purpose                                |
| --------------- | -------------------------------------------------------- | -------------------------------------- |
| `--font-ui`     | `"Cairo", "Segoe UI", system-ui, sans-serif`             | Primary UI typeface                    |
| `--font-data`   | `"IBM Plex Sans Arabic", "Cairo", system-ui, sans-serif` | Dense data / secondary                 |
| `--font-number` | `"IBM Plex Sans Arabic", "Cairo", system-ui, sans-serif` | All money & quantity figures (tabular) |

**Weights:**

| Token                | Value | Named weight            |
| -------------------- | ----- | ----------------------- |
| `--weight-light`     | `300` | Light                   |
| `--weight-regular`   | `400` | Regular — body          |
| `--weight-medium`    | `500` | Medium                  |
| `--weight-semibold`  | `600` | SemiBold — labels       |
| `--weight-bold`      | `700` | Bold — titles           |
| `--weight-extrabold` | `800` | ExtraBold — big numbers |
| `--weight-black`     | `900` | Black — wordmark        |

**Type scale** (base = 16px; never smaller in UI):

| Token        | Value  | Purpose                                 |
| ------------ | ------ | --------------------------------------- |
| `--text-2xs` | `13px` | Badges / micro-labels ONLY (never body) |
| `--text-xs`  | `14px` | Dense table meta                        |
| `--text-sm`  | `16px` | Secondary text — practical minimum      |
| `--text-md`  | `18px` | Default body / inputs                   |
| `--text-lg`  | `21px` | Emphasized body / list items            |
| `--text-xl`  | `26px` | Section titles                          |
| `--text-2xl` | `32px` | Screen titles                           |
| `--text-3xl` | `40px` | Big numbers / stat cards                |
| `--text-4xl` | `56px` | Running invoice TOTAL — the hero        |
| `--text-5xl` | `72px` | Day-close counted figure                |

**Line heights:**

| Token               | Value  | Purpose                    |
| ------------------- | ------ | -------------------------- |
| `--leading-tight`   | `1.15` | Big numbers & display      |
| `--leading-snug`    | `1.3`  | Titles                     |
| `--leading-normal`  | `1.55` | Body — generous for Arabic |
| `--leading-relaxed` | `1.7`  | Extra-loose                |

**Letter spacing & numeric features:**

| Token              | Value                | Purpose                                                   |
| ------------------ | -------------------- | --------------------------------------------------------- |
| `--tracking-label` | `0.02em`             | Latin micro-labels only; Arabic must NOT be letter-spaced |
| `--num-features`   | `"tnum" 1, "lnum" 1` | Tabular + lining figures for all money/quantities         |

**`.yomeya-num` utility class** — apply to any element rendering money or quantities (totals, table cells, ledger balances, stat numbers). Sets `font-family: var(--font-number)`, `font-feature-settings: var(--num-features)`, `font-variant-numeric: tabular-nums lining-nums`, `direction: ltr`, `unicode-bidi: isolate`.

### 4.4 Spacing & layout — `design/tokens/spacing.css`

**Spacing scale (8px base grid, 4px half-steps):**

| Token        | Value  |
| ------------ | ------ |
| `--space-0`  | `0`    |
| `--space-1`  | `4px`  |
| `--space-2`  | `8px`  |
| `--space-3`  | `12px` |
| `--space-4`  | `16px` |
| `--space-5`  | `20px` |
| `--space-6`  | `24px` |
| `--space-7`  | `32px` |
| `--space-8`  | `40px` |
| `--space-9`  | `48px` |
| `--space-10` | `64px` |
| `--space-11` | `80px` |
| `--space-12` | `96px` |

**Radii (soft, like a bound ledger; never pill-y):**

| Token           | Value   | Purpose                     |
| --------------- | ------- | --------------------------- |
| `--radius-xs`   | `4px`   | Smallest                    |
| `--radius-sm`   | `6px`   | Small                       |
| `--radius-md`   | `10px`  | Default control / card      |
| `--radius-lg`   | `14px`  | Large cards / modals        |
| `--radius-xl`   | `20px`  | Extra large                 |
| `--radius-full` | `999px` | Status pills / avatars ONLY |

**Control heights:**

| Token          | Value  | Purpose                                      |
| -------------- | ------ | -------------------------------------------- |
| `--control-sm` | `40px` | Small control                                |
| `--control-md` | `48px` | Default input / button (meets >=44px target) |
| `--control-lg` | `56px` | Primary payment actions                      |
| `--control-xl` | `64px` | Quick-grid tiles, F-key actions              |

**Layout constants:**

| Token              | Value    | Purpose                       |
| ------------------ | -------- | ----------------------------- |
| `--sidebar-width`  | `264px`  | Fixed RIGHT-side nav (RTL)    |
| `--topbar-height`  | `64px`   | Top bar height                |
| `--content-max`    | `1440px` | Max content width             |
| `--min-viewport-w` | `1366px` | Electron minimum window width |

**Border widths & focus ring dimensions:**

| Token                   | Value | Purpose                        |
| ----------------------- | ----- | ------------------------------ |
| `--border-width`        | `1px` | Default border                 |
| `--border-width-strong` | `2px` | Current row / focus emphasis   |
| `--focus-width`         | `3px` | Focus ring width               |
| `--focus-offset`        | `2px` | Focus ring offset from element |

### 4.5 Elevation & motion — `design/tokens/elevation.css`

**Shadows** (warm-tinted, low spread; shadow color base `rgba(40, 32, 20, …)`):

| Token            | Value                                                                   | Purpose                            |
| ---------------- | ----------------------------------------------------------------------- | ---------------------------------- |
| `--shadow-xs`    | `0 1px 2px rgba(40, 32, 20, 0.06)`                                      | Minimal lift                       |
| `--shadow-sm`    | `0 1px 3px rgba(40, 32, 20, 0.08), 0 1px 2px rgba(40, 32, 20, 0.05)`    | Slight card lift                   |
| `--shadow-md`    | `0 4px 10px rgba(40, 32, 20, 0.08), 0 1px 3px rgba(40, 32, 20, 0.06)`   | Default card / panel               |
| `--shadow-lg`    | `0 12px 28px rgba(40, 32, 20, 0.12), 0 4px 8px rgba(40, 32, 20, 0.06)`  | Floating panels                    |
| `--shadow-modal` | `0 24px 60px rgba(28, 22, 12, 0.24), 0 8px 18px rgba(28, 22, 12, 0.12)` | Modals / overlays (deeper tint)    |
| `--shadow-inset` | `inset 0 1px 2px rgba(40, 32, 20, 0.07)`                                | Sunken inputs / counted-cash field |

**Focus & danger rings** (box-shadow based — no layout shift):

| Token           | Value                               | Purpose                                 |
| --------------- | ----------------------------------- | --------------------------------------- |
| `--ring-focus`  | `0 0 0 3px rgba(77, 90, 160, 0.45)` | Keyboard focus ring (indigo-500 @ 45%)  |
| `--ring-danger` | `0 0 0 3px rgba(192, 57, 43, 0.35)` | Danger/error focus ring (red-600 @ 35%) |

**Motion:**

| Token             | Default                            | Reduced-motion | Purpose             |
| ----------------- | ---------------------------------- | -------------- | ------------------- |
| `--ease-standard` | `cubic-bezier(0.2, 0.0, 0.2, 1.0)` | unchanged      | Standard easing     |
| `--ease-out`      | `cubic-bezier(0.0, 0.0, 0.2, 1.0)` | unchanged      | Ease out            |
| `--duration-fast` | `120ms`                            | `0ms`          | Fast transitions    |
| `--duration-base` | `180ms`                            | `0ms`          | Default transitions |
| `--duration-slow` | `260ms`                            | `0ms`          | Slow transitions    |

### 4.6 Base reset — `design/tokens/base.css`

- Universal `box-sizing: border-box`.
- `html`: `font-size: 16px` (hard floor), `text-size-adjust: 100%`.
- `body`: `direction: rtl`, `text-align: right`, `background-color: var(--bg-app)`, `color: var(--text-body)`, `font-family: var(--font-ui)`, `font-size: var(--text-md)` (18px), `line-height: var(--leading-normal)` (1.55), antialiased smoothing, `text-rendering: optimizeLegibility`.
- Headings h1–h6: `font-weight: var(--weight-bold)`, `line-height: var(--leading-snug)`, `color: var(--text-strong)`, `text-wrap: balance`.
- Paragraphs: `text-wrap: pretty`.
- Form controls inherit font family/size/color.
- Links: `color: var(--brand)`, no underline at rest, underline on hover.
- `:focus-visible`: `outline: none`, `box-shadow: var(--ring-focus)`, `border-radius: var(--radius-sm)`.
- `::selection`: background `var(--indigo-200)`, color `var(--ink-900)`.

---

## 5. Component Catalog

Sixteen React primitives live under `design/components/`, grouped by concern. Each component ships as a trio: `*.jsx` (implementation), `*.d.ts` (props contract), `*.prompt.md` (usage rules). Specimen cards (`*.card.html`) render live demos — they load `design/styles.css` and `design/_ds_bundle.js`, and read components from `window.YomeyaDesignSystem_0000dd`.

### 5.1 Button — `design/components/buttons/`

Files: `design/components/buttons/Button.jsx`, `Button.d.ts`, `Button.prompt.md`, `buttons.card.html`.

Primary action button. **Always labelled — icon-only controls are forbidden by the brand.** Supports a leading icon node and a trailing F-key badge for keyboard-first POS workflows.

| Prop        | Type                                                           | Default     | Notes                                |
| ----------- | -------------------------------------------------------------- | ----------- | ------------------------------------ |
| `children`  | `React.ReactNode`                                              | required    | Label. Never omit.                   |
| `variant`   | `"primary" \| "secondary" \| "ghost" \| "success" \| "danger"` | `"primary"` | Visual intent                        |
| `size`      | `"sm" \| "md" \| "lg"`                                         | `"md"`      | 40 / 48 / 56px heights               |
| `icon`      | `React.ReactNode`                                              | `null`      | Leading icon node (e.g. Lucide SVG)  |
| `fKey`      | `string`                                                       | `null`      | Trailing shortcut badge, e.g. `"F2"` |
| `fullWidth` | `boolean`                                                      | `false`     | Stretch to container width           |
| `style`     | `React.CSSProperties`                                          | `{}`        | Merged last onto root `<button>`     |

Plus all `React.ButtonHTMLAttributes` (`disabled`, `onClick`, `type` defaults to `"button"`, …) via `...rest`.

**Variant intents** (from `Button.prompt.md`): `primary` — ink indigo, non-money actions (default); `secondary` — paper, bordered, cancels and non-destructive alternatives; `ghost` — text-only emphasis; `success` — green, money-in / confirm payment; `danger` — red, destructive / cancel invoice.

**Variant palette:**

| Variant     | bg                       | hover                | active                | fg                     | border                  |
| ----------- | ------------------------ | -------------------- | --------------------- | ---------------------- | ----------------------- |
| `primary`   | `var(--brand)`           | `var(--brand-hover)` | `var(--brand-active)` | `var(--text-on-brand)` | transparent             |
| `secondary` | `var(--surface-card)`    | `var(--paper-200)`   | `var(--paper-300)`    | `var(--text-body)`     | `var(--border-default)` |
| `ghost`     | transparent              | `var(--brand-wash)`  | `var(--brand-tint)`   | `var(--brand)`         | transparent             |
| `success`   | `var(--money-in-solid)`  | `var(--green-700)`   | `var(--green-800)`    | `#fff`                 | transparent             |
| `danger`    | `var(--money-out-solid)` | `var(--red-700)`     | `var(--red-800)`      | `#fff`                 | transparent             |

Disabled (all variants): bg `var(--paper-200)`, color `var(--text-disabled)`, border `1px solid var(--border-subtle)`, cursor `not-allowed`.

**Sizes:** `sm` — height `var(--control-sm)`, padding `0 16px`, font 15px; `md` — `var(--control-md)`, `0 22px`, 17px; `lg` — `var(--control-lg)`, `0 28px`, 19px. All use `var(--radius-md)`.

Key behaviors: press feedback `transform: translateY(1px)`; F-key badge in `var(--font-number)` at `0.78em`, LTR; 10px gap between icon/label/badge.

```jsx
// Payment confirm (sale screen)
<Button variant="success" size="lg" fKey="F2" icon={<i data-lucide="banknote" />}>
  كاش
</Button>

// Destructive
<Button variant="danger" icon={<i data-lucide="trash-2" />}>إلغاء الفاتورة</Button>

// Full-width secondary
<Button variant="secondary" fullWidth>إلغاء</Button>
```

### 5.2 Input — `design/components/forms/`

Files: `design/components/forms/Input.jsx`, `Input.d.ts`, `Input.prompt.md`, demo in `forms.card.html`.

Large warm text field (height `var(--control-md)`). Optional leading icon, label, hint, error. **Numeric mode** switches to the tabular number font and forces LTR for money/quantity fields.

| Prop        | Type                  | Default                | Notes                                                                         |
| ----------- | --------------------- | ---------------------- | ----------------------------------------------------------------------------- |
| `label`     | `string`              | —                      | Rendered above the control                                                    |
| `hint`      | `string`              | —                      | Helper text below; error wins when both set                                   |
| `error`     | `string`              | —                      | Turns border and hint red                                                     |
| `icon`      | `React.ReactNode`     | `null`                 | Leading icon node                                                             |
| `numeric`   | `boolean`             | `false`                | Tabular LTR numeric font                                                      |
| `suffix`    | `React.ReactNode`     | `null`                 | Trailing suffix, e.g. `"ج.م"`                                                 |
| `prominent` | `boolean`             | `false`                | Rests on white with visible hairline border instead of borderless sunken fill |
| `id`        | `string`              | auto (`React.useId()`) | Wired to `<label htmlFor>`                                                    |
| `style`     | `React.CSSProperties` | `{}`                   | On outer wrapper                                                              |

Plus all standard input attributes (`value`, `onChange`, `placeholder`, `onKeyDown`, …) via `...rest`. Extends `Omit<React.InputHTMLAttributes<HTMLInputElement>, "style">`.

Key behaviors: rest background `var(--surface-sunken)` (or `var(--surface-card)` when `prominent`); focus shows `1.5px solid var(--brand)` border; error shows `1.5px solid var(--money-out-solid)`. `numeric` sets `font-family: var(--font-number)`, `direction: ltr`, `text-align: left`, `tabular-nums lining-nums` — no masking or validation (caller's job).

```jsx
<Input label="اسم المحل" placeholder="محل الحاج سامي" />
<Input label="كام في الدرج دلوقتي؟" numeric suffix="ج.م" placeholder="0.00" />
<Input label="رقم التليفون" error="الرقم لازم يكون 11 رقم" numeric defaultValue="010" />
```

### 5.3 SearchBarcodeInput — `design/components/forms/`

Files: `design/components/forms/SearchBarcodeInput.jsx`, `SearchBarcodeInput.d.ts`, `SearchBarcodeInput.prompt.md`.

The single combined search + barcode field that anchors the sale screen: type to search items by name, or scan a barcode directly into it. **Do not split into two inputs.** Always full-width and `prominent`; the trailing barcode glyph signals scanner input. Fixed `aria-label="بحث أو باركود"`.

| Prop          | Type                      | Default                               | Notes                   |
| ------------- | ------------------------- | ------------------------------------- | ----------------------- |
| `value`       | `string`                  | —                                     | Controlled value        |
| `onChange`    | `(e) => void`             | —                                     | Standard change handler |
| `onSubmit`    | `(value: string) => void` | —                                     | Fired on Enter          |
| `placeholder` | `string`                  | `"ابحث باسم الصنف أو امسح الباركود…"` | Arabic default          |
| `style`       | `React.CSSProperties`     | `{}`                                  | On outer wrapper        |

```jsx
const [q, setQ] = React.useState("");
<SearchBarcodeInput
  value={q}
  onChange={(e) => setQ(e.target.value)}
  onSubmit={addItem}
/>;
```

### 5.4 MoneyAmount — `design/components/data-display/`

Files: `design/components/data-display/MoneyAmount.jsx`, `MoneyAmount.d.ts`, `MoneyAmount.prompt.md`, demo in `data.card.html`.

Renders a money value the Yomeya way: Latin tabular figures, thousands separators (`en-US` locale, always 2 decimals), currency suffix after the number, forced LTR with `unicodeBidi: "isolate"`. Used wherever a currency amount appears.

| Prop       | Type                                                 | Default     | Notes                                                        |
| ---------- | ---------------------------------------------------- | ----------- | ------------------------------------------------------------ |
| `value`    | `number \| string`                                   | required    | Comma-containing strings cleaned before parse; invalid → 0   |
| `tone`     | `"neutral" \| "in" \| "out" \| "muted" \| "onBrand"` | `"neutral"` | `in` → `var(--money-in)`, `out` → `var(--money-out)`         |
| `size`     | `"sm" \| "md" \| "lg" \| "xl"`                       | `"md"`      | Maps to `--text-sm`, `--text-lg`, `--text-2xl`, `--text-4xl` |
| `showSign` | `boolean`                                            | `false`     | `+ ` / `− ` prefix (negative always shows `− `)              |
| `currency` | `string`                                             | `"ج.م"`     | At `0.62em`; pass `""` to hide                               |
| `weight`   | `number`                                             | `700`       | CSS fontWeight                                               |
| `style`    | `React.CSSProperties`                                | `{}`        | Merged into outer span                                       |

`xl` (56px) is the hero size for the running cart total.

```jsx
<MoneyAmount value={3240} tone="in" size="lg" showSign />;
{
  /* renders: + 3,240.00 ج.م — green */
}
<MoneyAmount value={235.5} size="xl" tone="onBrand" />;
```

### 5.5 Badge — `design/components/data-display/`

Files: `design/components/data-display/Badge.jsx`, `Badge.d.ts`, `Badge.prompt.md`.

Small status pill with strict color semantics. `borderRadius: var(--radius-full)`, `fontSize: var(--text-2xs)`.

| Prop       | Type                                                      | Default     | Notes                                    |
| ---------- | --------------------------------------------------------- | ----------- | ---------------------------------------- |
| `children` | `React.ReactNode`                                         | required    | Label text                               |
| `tone`     | `"neutral" \| "brand" \| "success" \| "warn" \| "danger"` | `"neutral"` |                                          |
| `solid`    | `boolean`                                                 | `false`     | Filled variant: bg = tone fg, text white |
| `icon`     | `React.ReactNode`                                         | `null`      | 14×14 slot                               |
| `style`    | `React.CSSProperties`                                     | `{}`        |                                          |

```jsx
<Badge tone="success" solid>مدفوعة</Badge>
<Badge tone="brand">آجل</Badge>
<Badge tone="warn">قرب يخلص</Badge>
<Badge tone="danger">خلص</Badge>
```

### 5.6 DebtAgeBadge — `design/components/data-display/Badge.jsx`

Same files as Badge. Derives tone and Arabic copy from a debt age in days.

| Prop    | Type                  | Default  |
| ------- | --------------------- | -------- |
| `days`  | `number`              | required |
| `style` | `React.CSSProperties` | `{}`     |

Thresholds (exact): `days > 30` → tone `danger`, label `` `متأخر ${days} يوم` ``; `days > 7` → tone `warn`, label `` `${days} يوم` ``; otherwise tone `neutral`, label `` `${days} يوم` ``.

```jsx
<DebtAgeBadge days={4} />   {/* "4 يوم" — neutral */}
<DebtAgeBadge days={18} />  {/* "18 يوم" — warn */}
<DebtAgeBadge days={34} />  {/* "متأخر 34 يوم" — danger */}
```

### 5.7 StatCard — `design/components/data-display/`

Files: `design/components/data-display/StatCard.jsx`, `StatCard.d.ts`, `StatCard.prompt.md`.

Calm white report card: a question-style Arabic label + one large number. Money values delegate to `MoneyAmount`. Used on the reports screen and day summary.

| Prop    | Type                         | Default     | Notes                                             |
| ------- | ---------------------------- | ----------- | ------------------------------------------------- |
| `label` | `string`                     | required    | Owner's own question, e.g. `"كسبت كام الشهر ده؟"` |
| `value` | `number \| string`           | required    | The displayed figure                              |
| `money` | `boolean`                    | `false`     | Renders via `<MoneyAmount size="lg" />`           |
| `tone`  | `"neutral" \| "in" \| "out"` | `"neutral"` | Colors the value                                  |
| `sub`   | `React.ReactNode`            | `null`      | Sub-line beneath the number                       |
| `icon`  | `React.ReactNode`            | `null`      | 18×18 next to the label                           |
| `style` | `React.CSSProperties`        | `{}`        |                                                   |

```jsx
<StatCard label="كسبت كام الشهر ده؟" value={12450} money tone="in" sub="بعد كل المصروفات" />
<StatCard label="ليك عند العملاء" value={6300} money tone="out" />
<StatCard label="فواتير النهارده" value="38" />
```

### 5.8 Toast — `design/components/feedback/`

Files: `design/components/feedback/Toast.jsx`, `Toast.d.ts`, `Toast.prompt.md`, demo in `feedback.card.html`.

Non-blocking warm notification, `role="status"`. Never modal, never alarming. Leading semantic color bar on the inline-start edge (4px), width 380px. Use `warn` for the brand's non-blocking nudge (e.g. selling below cost). Keep copy warm and Egyptian colloquial.

| Prop      | Type                                        | Default         | Notes                                   |
| --------- | ------------------------------------------- | --------------- | --------------------------------------- |
| `title`   | `React.ReactNode`                           | —               | Bold heading                            |
| `message` | `React.ReactNode`                           | —               | Body                                    |
| `tone`    | `"success" \| "warn" \| "danger" \| "info"` | `"info"`        | Bar/icon/wash colors                    |
| `icon`    | `React.ReactNode`                           | info-circle SVG | 24×24                                   |
| `onClose` | `() => void`                                | —               | Renders × button (`aria-label="إغلاق"`) |
| `action`  | `React.ReactNode`                           | `null`          | Inline action node                      |
| `style`   | `React.CSSProperties`                       | `{}`            |                                         |

```jsx
<Toast
  tone="warn"
  title="بتبيع بأقل من تمنها"
  message="سعر البيع أقل من تكلفة الصنف — تمام لو ده قصدك."
  onClose={dismiss}
/>
<Toast tone="success" title="اتسجلت الفاتورة" message="3 أصناف — 235.00 ج.م كاش." />
```

### 5.9 EmptyState — `design/components/feedback/`

Files: `design/components/feedback/EmptyState.jsx`, `EmptyState.d.ts`, `EmptyState.prompt.md`.

Centered empty-state block. Brand rule: **exactly one reassuring sentence and exactly one CTA.** Icon sits in a 72×72 brand-wash disc — never change the disc's palette. Keep title and message reassuring, not apologetic.

| Prop      | Type                  | Default               |
| --------- | --------------------- | --------------------- |
| `icon`    | `React.ReactNode`     | document SVG fallback |
| `title`   | `React.ReactNode`     | —                     |
| `message` | `React.ReactNode`     | —                     |
| `action`  | `React.ReactNode`     | `null`                |
| `style`   | `React.CSSProperties` | `{}`                  |

```jsx
<EmptyState
  title="لسه مفيش عملاء في الدفتر"
  message="أول ما تبيع آجل لحد، هيتسجل هنا برصيده."
  action={<Button variant="primary">بيع آجل جديد</Button>}
/>
```

### 5.10 BackupPill — `design/components/feedback/`

Files: `design/components/feedback/BackupPill.jsx`, `BackupPill.d.ts`, `BackupPill.prompt.md`.

Persistent backup-status pill for the top bar — the product's core reassurance element ("بياناتي في أمان؟"). **Must always be visible.** Carries the one sanctioned emoji usage (✅ as status glyph). `stale` is a nudge, not an error.

| Prop     | Type                           | Default             |
| -------- | ------------------------------ | ------------------- |
| `status` | `"ok" \| "syncing" \| "stale"` | `"ok"`              |
| `time`   | `string`                       | `"النهارده 10:42م"` |
| `style`  | `React.CSSProperties`          | `{}`                |

States (exact): `ok` → glyph `✅`, label `"آخر نسخة"`, green wash; `syncing` → glyph `↻`, label `"بيتحفظ"`, amber wash; `stale` → glyph `⚠️`, label `"محتاج نسخة"`, red wash. Render pattern: `{glyph} {label}: {time}` — the time span always uses `var(--text-body)` regardless of status color.

```jsx
<BackupPill status="ok" time="النهارده 10:42م" />
<BackupPill status="syncing" time="بيتحفظ دلوقتي" />
<BackupPill status="stale" time="امبارح 9:10م" />
```

### 5.11 InvoiceTable — `design/components/pos/`

Files: `design/components/pos/InvoiceTable.jsx`, `InvoiceTable.d.ts`, `InvoiceTable.prompt.md`, demo in `pos-sale.card.html`.

Dense invoice line table for the sale screen. RTL columns: # · الصنف · الكمية · السعر · الإجمالي (grid tracks `56px 1fr 128px 132px 148px`, row height 56px). Current row highlighted: `background: var(--row-active)` + `inset 3px 0 0 0 var(--brand)` accent. Rows striped (`var(--surface-card)` / `var(--row-stripe)`).

| Prop          | Type                                | Default | Notes                                  |
| ------------- | ----------------------------------- | ------- | -------------------------------------- |
| `rows`        | `InvoiceRow[]`                      | `[]`    | Line items                             |
| `activeIndex` | `number`                            | `0`     | Highlighted current row                |
| `onRowClick`  | `(index: number) => void`           | —       | Enables row selection + pointer cursor |
| `onQtyChange` | `(index: number, delta: ±1) => void`| —       | Renders a per-row −/+ qty stepper (aria-labelled `invoiceTable.increase`/`decrease`); the pointer counterpart to the active-row **+**/**−** keys. A decrement at qty 1 removes the line. |
| `style`       | `React.CSSProperties`               | `{}`    |                                        |

`InvoiceRow`: `name: string` (required), `qty: number` (required), `price: number` (required), `note?: string` (e.g. variant or `"بيع سريع"`).

**Line totals are computed internally** (`qty × price`) — do not pass them in.

```jsx
<InvoiceTable
  activeIndex={1}
  rows={[
    { name: "شاي العروسة 250جم", qty: 2, price: 40 },
    { name: "رز الضحى 1ك", qty: 1, price: 135 },
    { name: "بيع متنوع", qty: 1, price: 25, note: "بيع سريع" },
  ]}
  onRowClick={(i) => setActive(i)}
/>
```

### 5.12 TotalPanel — `design/components/pos/`

Files: `design/components/pos/TotalPanel.jsx`, `TotalPanel.d.ts`, `TotalPanel.prompt.md`.

Giant total panel — the running invoice total as the hero number, on the brand surface, readable from 2 meters. Pair directly beneath InvoiceTable on the sale screen. Background `var(--brand)`, total via `<MoneyAmount tone="onBrand" size="xl" weight={800} />` under the `"الإجمالي"` label; item count row reads `"عدد الأصناف: {itemCount}"`; discount row only renders when `discount > 0`.

| Prop        | Type                  | Default |
| ----------- | --------------------- | ------- |
| `total`     | `number`              | `0`     |
| `itemCount` | `number`              | `0`     |
| `discount`  | `number`              | `0`     |
| `style`     | `React.CSSProperties` | `{}`    |

```jsx
<TotalPanel total={235.5} itemCount={4} discount={5} />
```

### 5.13 QuickGrid — `design/components/pos/`

Files: `design/components/pos/QuickGrid.jsx`, `QuickGrid.d.ts`, `QuickGrid.prompt.md`.

Top-12 quick-grid of best-selling item tiles for the sale screen's side rail. Large tap targets (`minHeight: var(--control-xl)` = 64px) with name + price (price in `var(--font-number)`, brand color, `ج.م` suffix at 0.7em). **Caller supplies the already-sorted top items and limits to 12.** Use `columns={1}` for the narrow side rail or `columns={2}`.

| Prop      | Type                        | Default |
| --------- | --------------------------- | ------- |
| `items`   | `QuickItem[]`               | `[]`    |
| `columns` | `number`                    | `2`     |
| `onPick`  | `(item: QuickItem) => void` | —       |
| `style`   | `React.CSSProperties`       | `{}`    |

`QuickItem`: `name: string`, `price: number` (both required).

```jsx
<QuickGrid
  columns={2}
  onPick={addItem}
  items={[
    { name: "شاي العروسة 250جم", price: 40 },
    { name: "رز الضحى 1ك", price: 135 },
  ]}
/>
```

### 5.14 VariantPicker — `design/components/pos/`

Files: `design/components/pos/VariantPicker.jsx`, `VariantPicker.d.ts`, `VariantPicker.prompt.md`, demo in `pos-variant-ledger.card.html`.

Size × color variant grid with per-cell stock counts for "model" items (e.g. abayas). Rows = sizes, columns = colors. Header corner cell: `"المقاس \ اللون"`. Use on the sale screen and inventory detail.

| Prop     | Type                     | Default | Notes                                          |
| -------- | ------------------------ | ------- | ---------------------------------------------- |
| `sizes`  | `string[]`               | `[]`    | Row labels                                     |
| `colors` | `VariantColor[]`         | `[]`    | Column headers                                 |
| `stock`  | `Record<string, number>` | `{}`    | Keyed `"${size}\|${color}"`; missing = 0 (out) |
| `lowAt`  | `number`                 | `2`     | At-or-below shows amber (low)                  |
| `onPick` | `(size, color) => void`  | —       | Only fires for in-stock cells                  |
| `style`  | `React.CSSProperties`    | `{}`    |                                                |

`VariantColor`: `name: string` (required, used as stock key), `swatch?: string` (CSS color for a 14×14 circular dot).

Stock states: **out** (`qty <= 0`) — paper-200 fill, qty replaced by `"—"`, label `"خلص"`, disabled; **low** (`qty <= lowAt`) — `var(--warn-wash)` fill, qty in `var(--warn)`; in-stock — white, hover `var(--brand-wash)`; in-stock sub-label `"قطعة"`. Cells 76×56px. **Only non-out cells are clickable.**

```jsx
<VariantPicker
  sizes={["52", "54", "56"]}
  colors={[
    { name: "أسود", swatch: "#222" },
    { name: "كحلي", swatch: "#26324d" },
  ]}
  stock={{ "54|أسود": 2, "56|كحلي": 7 }}
  lowAt={2}
  onPick={(size, color) => add(size, color)}
/>
```

### 5.15 LedgerCard — `design/components/pos/`

Files: `design/components/pos/LedgerCard.jsx`, `LedgerCard.d.ts`, `LedgerCard.prompt.md`.

Customer/supplier ledger card in shop language: relationship direction, outstanding balance, debt-aging badge, contextual action button. Avatar = first character of `name` in a 46×46 brand-tint circle.

| Prop       | Type                       | Default      | Notes                                |
| ---------- | -------------------------- | ------------ | ------------------------------------ |
| `name`     | `string`                   | —            | Required                             |
| `balance`  | `number`                   | `0`          | `<= 0` = settled                     |
| `type`     | `"customer" \| "supplier"` | `"customer"` |                                      |
| `ageDays`  | `number`                   | `0`          | Drives aging badge (customers only)  |
| `phone`    | `string`                   | `null`       | Rendered LTR in `var(--font-number)` |
| `lastNote` | `React.ReactNode`          | `null`       | Small note line                      |
| `onAction` | `() => void`               | —            | Action button handler                |
| `style`    | `React.CSSProperties`      | `{}`         |                                      |

Behavior: customer → relation text `"ليك عند"`, action `"سدّد"` (success variant); supplier → relation text `"عليك لـ"`, action `"ادفع له"` (primary variant). Settled (`balance <= 0`) → `<Badge tone="success">مسدد</Badge>`, action hidden. Aging badge: customers only, when not settled and `ageDays > 0`, via `DebtAgeBadge` (red past 30 days).

```jsx
<LedgerCard name="الحاج سامي" balance={450} type="customer" ageDays={34}
  phone="0100 123 4567" onAction={collect} lastNote="آخر حركة: بيع آجل امبارح" />
<LedgerCard name="مخزن النور للجملة" balance={8750} type="supplier"
  lastNote="فاتورة شراء #142" onAction={pay} />
```

### 5.16 PaymentModal — `design/components/pos/`

Files: `design/components/pos/PaymentModal.jsx`, `PaymentModal.d.ts`, `PaymentModal.prompt.md`, demo in `pos-payment.card.html`.

Cash payment modal — «استلمت كام؟». Owner enters the received amount; the modal computes change ("الباقي") and offers up to 4 quick-amount chips. Single-purpose, keyboard-friendly: input is auto-focused, Enter confirms, **leaving the input empty signals exact payment** (hint: `"سيبها فاضية لو الزبون دفع بالظبط — Enter بتقفل البيعة."`).

| Prop        | Type                             | Default | Notes                                |
| ----------- | -------------------------------- | ------- | ------------------------------------ |
| `total`     | `number`                         | `0`     | Amount due                           |
| `open`      | `boolean`                        | `true`  | `false` renders `null`               |
| `onConfirm` | `({ received, change }) => void` | —       | Called only when `received >= total` |
| `onClose`   | `() => void`                     | —       | Backdrop click or "رجوع" button      |
| `style`     | `React.CSSProperties`            | `{}`    | On backdrop overlay                  |

Change strip labels (exact): exact payment → `"مظبوط — مفيش باقي"`; enough → `"الباقي للزبون"` (green wash); not enough → `"ناقص"` (red wash). Confirm button `"تمام البيعة"` (`variant="success" size="lg" fKey="Enter"`) is disabled until received covers the total; cancel is `"رجوع"` (secondary, lg). Quick chips derive from `total` plus the `[50, 100, 200, 500]` banknotes ≥ total and the next multiple of 50.

```jsx
<PaymentModal
  total={235.5}
  open={paying}
  onConfirm={({ received, change }) => finish(change)}
  onClose={() => setPaying(false)}
/>
```

---

## 6. Screens & Patterns (the POS UI kit)

`design/ui_kits/yomeya-pos/` is a high-fidelity click-through recreation of the desktop app: all 9 screens, one JSX file per screen, routed from `index.html`.

### 6.1 Running the prototype

**Serve it over http — do not open the file directly.** Verified: because the in-browser Babel fetches each screen's JSX via XHR, the browser blocks those requests on `file://` and the prototype renders blank. Serve the repo and open the kit over http instead, e.g. `python -m http.server --directory design 8753` then open `http://localhost:8753/ui_kits/yomeya-pos/index.html`. No build step — it loads React 18.3.1, ReactDOM 18.3.1, Babel Standalone 7.29.0, and Lucide from unpkg CDNs, transpiles JSX client-side (`type="text/babel"`), and links the design system via `design/styles.css` (`../../styles.css`). Script load order matters: `lib.jsx` → `shared.jsx` → `Sidebar.jsx` → `TopBar.jsx` → `LockScreen.jsx` → `FirstRunWizard.jsx` → 9 screen files → inline app bootstrap. Minimum width is `var(--min-viewport-w)` (1366px); below that the stage scrolls horizontally.

### 6.2 App frame

- Flex row: `Sidebar` on the **right** (RTL, `var(--sidebar-width)`, `background: var(--surface-brand)`), `<main>` fills the rest.
- **Sidebar** (`design/ui_kits/yomeya-pos/Sidebar.jsx`): wordmark at top (mark 38×38 + «يومية» weight 900, 26px + "YOMEYA" in font-number, 11px, 0.18em tracking), 9 nav items from `NAV_ITEMS`, lock button at bottom — `"اقفل الشاشة"` normally, `"الدفاتر مقفولة"` in sale-only mode. Active item gets a 3px white indicator bar.
- **TopBar** (`design/ui_kits/yomeya-pos/TopBar.jsx`): `var(--topbar-height)`, screen title + question subtitle on the start side; drawer balance pill (`"الدرج"` + `MoneyAmount tone="in"` on `var(--money-in-wash)`) and `<BackupPill status="ok" time="النهارده 10:42م" />` on the end side.

### 6.3 The 9-screen map — one question per screen

| Key         | Arabic title        | The one question           | Key interactions                                                                                                                                                           |
| ----------- | ------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sale`      | البيع               | عايز أبيع دلوقتي           | QuickGrid (12 items); SearchBarcodeInput (unknown → بيع سريع); +/− on active row; F2 cash modal; F3 credit; F4 discount toggle; F5 quick sale; F8 return modal; Esc clears |
| `inventory` | الأصناف والمخزون    | عندي إيه، بكام، وفاضل كام؟ | Search filter; stock badges (متوفر/قرب يخلص/خلص/سالب); "موديل بتشكيلة" row expands to VariantPicker; "صنف جديد" modal (amber below-cost callout)                           |
| `customers` | دفتر العملاء        | مين واخد مني كام ومن امتى؟ | LedgerCards sorted largest-balance-first; full statement with running balance; "سدّد" writes a green history line; "عميل جديد" modal                                       |
| `suppliers` | الموردون والمشتريات | أنا عليّ كام لمين؟         | LedgerCards with "ادفع له"; "مورد جديد" modal; "فاتورة شراء جديدة" modal with live credit-remainder callout                                                                |
| `expenses`  | المصروفات           | صرفت إيه على المحل؟        | Quick-entry: amount + category chips (إيجار/كهربا/أجور/نقل/أخرى) + optional note; StatCard with today's total                                                              |
| `drawer`    | الخزنة              | الفلوس جت منين وراحت فين؟  | Movement ledger with running balance per line; "حطيت فلوس في الدرج" (إيداع) and "سحب شخصي" modals; 3 StatCards                                                             |
| `close`     | تقفيل اليومية       | اليوم ده طلع إيه؟          | 3-step ritual (§6.5); triggered globally by F9                                                                                                                             |
| `reports`   | التقارير            | المحل كسبان ولا خسران؟     | 6 reports: ملخص اليوم / الأرباح والخسائر / الأكثر مبيعًا والأكثر ربحًا / النواقص (printable) / الديون وأعمارها / كشف الخزنة                                                |
| `settings`  | الإعدادات           | بياناتي في أمان؟           | 3-copy backup status (hard-drive/USB/Google Drive) + restore + restore-drill; shop data; printer test; PIN toggle; "معالج أول مرة" opens FirstRunWizard                    |

Nav metadata lives in `NAV_ITEMS` in `design/ui_kits/yomeya-pos/shared.jsx` (keys, Arabic labels, Lucide icon names: shopping-cart, package, notebook-tabs, truck, receipt-text, wallet, moon + F9, chart-no-axes-column, settings).

### 6.4 Complete keyboard map

All shortcuts registered on `window` via `addEventListener("keydown")`.

| Key           | Scope                     | Behavior                                                                                                   |
| ------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------- |
| **F2**        | البيع (no modal open)     | Opens PaymentModal («استلمت كام؟»). Empty «المستلم» = exact cash → F2 then Enter completes the common sale |
| **F3**        | البيع (no modal open)     | Credit sale (آجل) — clears invoice rows, shows info Toast                                                  |
| **F4**        | البيع (no modal open)     | Opens the discount input (قيمة أو نسبة على إجمالي الفاتورة — ق-10); empty/0 clears it. _Prototype stub toggles 0↔5._ |
| **F5**        | البيع (no modal open)     | Quick sale — adds a `"بيع متنوع"` line (manual price, **cost = 0**, ق-8). _Prototype stub uses price 25._   |
| **F8**        | البيع (no modal open)     | Opens the return modal (مرتجع) — see §6.5 «Returns flow». _Prototype modal is a stub._                     |
| **F9**        | Global (unless locked)    | Navigates to تقفيل اليومية from anywhere; also badged on the "اعتماد التقفيلة" button in step 2            |
| **Esc**       | البيع (no modal open)     | Clears the entire current invoice (rows, active index, discount)                                           |
| **Esc**       | Any open Modal            | Closes it (`onClose`)                                                                                      |
| **+** / **−** | البيع (no modal open)     | Increment / decrement qty of the active row; row removed at qty ≤ 0                                        |
| **0–9**       | LockScreen                | PIN digits (max 4; auto-unlock after the 4th)                                                              |
| **Backspace** | LockScreen                | Removes last PIN digit                                                                                     |
| **Enter**     | FirstRunWizard items step | Adds the item from either field                                                                            |

### 6.5 Recurring patterns

- **Modals** (`Modal` in `design/ui_kits/yomeya-pos/shared.jsx`): fixed overlay `rgba(28,22,12,0.42)`; card with `var(--radius-lg)` + `var(--shadow-modal)`; header = 38×38 brand-tint icon container (`var(--radius-md)` rounded square, not a circle) + title + circular close button (`var(--radius-full)`); Esc always closes; standard footer = secondary Cancel (`flex: 1`) + primary/success Confirm (`flex: 2`); default width 520, overridden per modal (480/520/560/660).
- **Tables** (`Tbl` in shared.jsx): sunken 42px header row, striped 52px data rows, active row gets `var(--row-active)` + inset 3px brand accent, optional `onRowClick`.
- **Panels** (`Panel` in shared.jsx): white card, hairline border, `var(--radius-lg)`, `var(--shadow-sm)`, optional icon+title header with trailing `action` node.
- **Two-column splits**: customers 380px | 1fr, suppliers 360px | 1fr, expenses 380px | 1fr, reports 300px | 1fr, settings 1.2fr | 1fr — all `display: grid` with `gap: 16; padding: 24`.
- **Day-close ritual** (`design/ui_kits/yomeya-pos/DayCloseScreen.jsx`), 3 steps: **1 المتوقع في الدرج** — system-calculated breakdown ending in `"المفروض في الدرج دلوقتي"` → `"عدّيت الفلوس — أكتب المعدود"` button; **2 عدّ الفلوس** — large 52px count input, live diff callout (مطابق green / عجز red / زيادة amber), optional blame-free reason field, `"اعتماد التقفيلة"` (success, F9 badge); **3 ملخص اليوم** — StatCards grid, `"اتقفلت يومية النهارده"` Badge + BackupPill, `"ابدأ يوم جديد"` resets.
- **First-run wizard** (`design/ui_kits/yomeya-pos/FirstRunWizard.jsx`), 4 steps inside a 660-wide Modal titled `"أهلًا بيك في يومية — 4 خطوات وتبدأ"`: المحل (shop name required) → الخزنة (opening drawer balance, exactness not required) → الأصناف (name + sell price; Enter adds; chips as brand Badges) → النسخ الاحتياطي (3 backup targets, "نصيحة من القلب" note). Footer: `"رجوع"` / `"التالي"` / `"ابدأ الشغل"` (success, last step).
- **Lock / sale-only mode** (`design/ui_kits/yomeya-pos/LockScreen.jsx` + app state): three states — `"off"`, `"locked"` (full-screen PIN overlay on `var(--surface-brand)`, zIndex 80, 76×64px keypad keys), `"saleOnly"` (books locked, selling works). From the lock screen, `"كمّل بيع — من غير الرقم"` enters sale-only; in sale-only, non-sale nav items show a lock glyph and route through the PIN overlay.
- **Empty states**: SaleScreen shows a dashed-border centered `EmptyState` when the invoice is empty; statement panels fall back to a centered line of text.
- **Loading states**: any async read (reports, statements, search, Drive restore) shows an inline skeleton or a centered `"بنحمّل..."` line **in the panel's own space** — never a full-screen blocker, never a spinner over live data. Local SQLite reads are near-instant, so loading UI is for the rare slow path only.
- **Error / failure states**: a failed action shows a **blame-free** inline `Callout` (tone `out`) carrying the Arabic message from the error dictionary (`messageKey` → `i18n/ar.ts`, TECH §3) — never a raw code or English. Recoverable failures (backup, print, restore) keep the user's data on screen and offer «حاول تاني». Same one-sentence voice as empty states.
- **Returns flow (مرتجع)** — F8 opens the return modal. v1 covers three shapes: **(1) مرتجع كامل على فاتورة** — pick the original invoice; refund follows the original payment (cash → `return_refund` out of the drawer / credit → reduce the customer's book / mixed → credit first then cash). **(2) مرتجع جزئي** — a subset of quantities (capped at remaining); the invoice-discount share is reversed pro-rata. **(3) مرتجع بدون فاتورة** — a quick refund line by description/price (mirrors quick-sale, cost = 0). Each return is a new `kind='return'` invoice — nothing edited or deleted (ق-6). (Supplier/purchase returns are out of v1.) _The prototype modal is a stub; this is the spec to build._
- **Callout banners** (`Callout` in shared.jsx): tone-mapped washes (`info`/`in`/`out`/`warn`) for live computed results in modals (credit remainder, refund amount), optional trailing `MoneyAmount`.

### 6.6 Sample data

`YOMEYA_CATALOG` in `design/ui_kits/yomeya-pos/shared.jsx` — the canonical 12 sample items used by QuickGrid and search: شاي العروسة 250جم (40) / رز الضحى 1ك (135) / سكر أبيض 1ك (38) / زيت عافية 1ل (72) / مكرونة الملكة 400جم (18) / صابون رابسو (26) / لبن جهينة 1ل (44) / جبنة بيضا 1ك (95) / بيض طبق (165) / دقيق فاخر 1ك (29) / شيبسي كبير (15) / مياه حياة 1.5ل (12).

### 6.7 Screens specified elsewhere, not yet designed

Decided in the product plan / TECH but with **no wireframe or component spec yet** — flagged so they aren't missed before build. Each needs a design pass with the same adherence gate (design/SKILL.md) as the nine core screens:

- **License / activation / trial / clock-rollback** (ق-21, TECH §9): the activation screen (showing the device-fingerprint code), the trial countdown, and the clock-tampering notice have no wireframe yet. (Read-only enforcement can reuse the existing «sale-only» lock visual at §6.5.)
- **F1 contextual help-video overlay** (product-plan §10.5): the F1 affordance is named but has no overlay/player spec.
- **Drawer manual-movement correction** (§7.3, ACCOUNTING decision 9): the modal to post a **reversing entry** for a mistyped expense / owner-draw / cash movement — append-only correction, never an edit — is undrawn.

---

## 7. Preserved-Files Index

Everything from the original design-system folder lives under `design/`. **`design/` is build-time reference, not shipped code** — it is reference-until-built: durable pieces migrate into the real app, and the component source, prototype, and specimen cards are deleted per-screen once the matching real screen is built and verified (commit first; see "Using This During Implementation" above). How the pieces relate:

| Path                                 | What it is                                                                                                       |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `design/styles.css`                  | Global CSS entry point — `@import`s the six `tokens/*.css` files, nothing else. Consumers link this one file     |
| `design/readme.md`                   | The original master design guide (this document supersedes it as the canonical reference; it remains as source)  |
| `design/SKILL.md`                    | Agent-Skills-compatible entry for loading the system into Claude Code                                            |
| `design/_adherence.oxlintrc.json`    | Lint rules enforcing the token/component contract (see below)                                                    |
| `design/_ds_bundle.js`               | Pre-built component bundle that specimen cards load; exposes `window.YomeyaDesignSystem_0000dd`                  |
| `design/_ds_manifest.json`           | Design-system manifest                                                                                           |
| `design/tokens/`                     | `fonts.css`, `colors.css`, `typography.css`, `spacing.css`, `elevation.css`, `base.css` — all token values in §4 |
| `design/assets/fonts/`               | 12 `.ttf` files: Cairo (7 weights) + IBM Plex Sans Arabic (5 weights)                                            |
| `design/assets/logo/yomeya-mark.svg` | The brand mark — single-path nib/"Y", viewBox `541.1 484.6 963.9 1074.4`, monochrome `currentColor`, no opacity tiers, 1-bit-receipt-safe |
| `design/assets/logo/yomeya-mark-ink.svg` | Baked-ink variant of the mark, filled `#282049` — for standalone / favicon contexts where `currentColor` would render black |
| `design/assets/icons/`               | Favicon + Windows `.ico` app-icon set: `favicon.ico`, `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png`, `icon-16`…`icon-1024` PNGs, and `icon.ico` (the multi-res Windows app icon that `electron-builder.yml` references — see TECH.md §ت-8) |
| `design/guidelines/`                 | 15 foundation specimen cards: brand (2), color (6), spacing (3), type (4)                                        |
| `design/components/buttons/`         | Button (`.jsx` + `.d.ts` + `.prompt.md` + `buttons.card.html`)                                                   |
| `design/components/forms/`           | Input, SearchBarcodeInput + `forms.card.html`                                                                    |
| `design/components/data-display/`    | MoneyAmount, Badge + DebtAgeBadge, StatCard + `data.card.html`                                                   |
| `design/components/feedback/`        | Toast, EmptyState, BackupPill + `feedback.card.html`                                                             |
| `design/components/pos/`             | InvoiceTable, TotalPanel, QuickGrid, VariantPicker, LedgerCard, PaymentModal + 3 demo cards                      |
| `design/ui_kits/yomeya-pos/`         | The 9-screen click-through prototype (`index.html` + per-screen JSX + `shared.jsx` + `lib.jsx`)                  |
| `design-reference/`                  | Committed screenshot set of all 9 screens + their modals/states (24 PNGs + `README.md`); the frozen visual record — **survives the eventual `design/` deletion** (see `design-reference/README.md`) |

**How the pieces relate:**

- Component **specimen cards** (`*.card.html`) link `design/styles.css` for tokens and load `design/_ds_bundle.js` for the components, reading them from `window.YomeyaDesignSystem_0000dd`.
- The **UI kit** is self-contained via `design/ui_kits/yomeya-pos/lib.jsx` — a snapshot copy of the component source assigned to the same `window.YomeyaDesignSystem_0000dd` global. Its file header states: _"Regenerate if the source components in `/components` change."_ Screen files destructure components from that global.
- Shared kit helpers (`Icon`, `Panel`, `Tbl`, `Num`, `Modal`, `ModalBody`, `FormGrid`, `FieldFull`, `FieldLabel`, `ChipGroup`, `Callout`, `ModalNote`, plus `YOMEYA_CATALOG` and `NAV_ITEMS`) live in `design/ui_kits/yomeya-pos/shared.jsx`, exported onto `window`.

**Adherence lint** (`design/_adherence.oxlintrc.json`, plugins `react` + `import`, all rules warn):

1. **No deep component imports** — import from `index.js`, never `components/buttons/**`, `components/data-display/**`, `components/feedback/**`, `components/forms/**`, `components/pos/**`, or `ui_kits/yomeya-pos/**` (exception: `**/index.js`). Note: no `index.js` barrel currently exists under `design/` — consumers read components from the `window.YomeyaDesignSystem_0000dd` global, so this rule's `index.js` import target is aspirational.
2. **No raw hex colors** — string literals matching `#[0-9a-fA-F]{3,8}` are flagged: "Raw hex color — use a design-system color token via var()."
3. **No raw px values** — literals matching `\d+px` are flagged: "Raw px value — use a design-system spacing token via var()."
4. **No off-brand fonts** — `font-family` other than `Cairo` or `IBM Plex Sans Arabic` is flagged.
5. **Component prop contracts** — unknown props are rejected, and enum props are enforced for: `BackupPill.status` (ok|syncing|stale), `Badge.tone` (neutral|brand|success|warn|danger), `Button.variant` (primary|secondary|ghost|success|danger) and `Button.size` (sm|md|lg), `LedgerCard.type` (customer|supplier), `MoneyAmount.tone` (neutral|in|out|muted|onBrand) and `MoneyAmount.size` (sm|md|lg|xl), `StatCard.tone` (neutral|in|out), `Toast.tone` (success|warn|danger|info).
6. **Token registry** (`x-omelette.tokens`): 130+ named tokens across color, font, spacing, radius, shadow, and motion — all design values must reference these, no raw values in code.

---

## 8. Extending the System

1. **Read `yomeya-product-plan.md` (repo root) first.** It is the canonical plan and is newer than the copy the design system was built from — it includes decision **ق-23** (inventory shrinkage) on top of ق-1…ق-22.
2. **Author against the semantic tokens** (`--money-in`, `--surface-card`, `--text-body`, …) — never the raw scales (`--green-600`, `--paper-200`, …) and never raw hex/px values. The adherence lint warns on violations.
3. **Never break the three color meanings.** Green = money in/success, red = money out/overdue/destructive, amber = non-blocking warning. None of them decorate.
4. **The voice stays Egyptian and jargon-free.** Use the translation dictionary in §2 for every label; warnings nudge, never block; copy is blame-free.
5. **Icons never go label-less.** Every icon pairs with an Arabic label, everywhere.
6. **Compose the existing primitives** via the published API (props contracts in the `.d.ts` files, usage rules in the `.prompt.md` files) — do not re-implement them. If a component's source changes, regenerate `design/ui_kits/yomeya-pos/lib.jsx` so the prototype stays in sync.
7. **Respect the calm:** no gradients, no glassmorphism, no bounce, no pill-shaped containers, no emoji outside the backup pill, exactly one sentence + one CTA in empty states, and every new screen must answer one question in Hag Sami's head.
