---
name: Yomeya «يومية»
description: The shopkeeper's ledger that does the math itself and never gets lost — an offline, Arabic-first, RTL desktop POS for small Egyptian shops.
colors:
  page: "#F7F1E6"
  surface-card: "#FFFFFF"
  surface-raised: "#FCFAF4"
  surface-sunken: "#EFE8D8"
  border-subtle: "#E4DAC6"
  border-default: "#D3C6AC"
  ink-strong: "#221E18"
  ink-body: "#463F35"
  ink-muted: "#6A6052"
  ink-subtle: "#8C8170"
  ink-placeholder: "#B3A992"
  ink-disabled: "#CFC6B2"
  brand: "#2C376B"
  brand-hover: "#3A4684"
  brand-active: "#232C57"
  brand-tint: "#E2E5F2"
  brand-wash: "#F0F2F9"
  text-on-brand: "#EEF0F8"
  money-in: "#166A3F"
  money-in-solid: "#1C8049"
  money-in-wash: "#EEF8F0"
  money-out: "#A82E22"
  money-out-solid: "#C0392B"
  money-out-wash: "#FDEEEB"
  warn: "#9C6209"
  warn-solid: "#C17E12"
  warn-wash: "#FDF7E8"
  overlay-scrim: "rgba(28,22,12,0.42)"
typography:
  display-xl:
    fontFamily: "IBM Plex Sans Arabic, Cairo, system-ui, sans-serif"
    fontSize: "72px"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "normal"
  display:
    fontFamily: "IBM Plex Sans Arabic, Cairo, system-ui, sans-serif"
    fontSize: "56px"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "normal"
  headline:
    fontFamily: "Cairo, Segoe UI, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "normal"
  title:
    fontFamily: "Cairo, Segoe UI, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "normal"
  body:
    fontFamily: "Cairo, Segoe UI, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  label:
    fontFamily: "IBM Plex Sans Arabic, Cairo, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.02em"
  numeric:
    fontFamily: "IBM Plex Sans Arabic, Cairo, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "normal"
rounded:
  xs: "4px"
  sm: "6px"
  md: "10px"
  lg: "14px"
  xl: "20px"
  full: "999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "7": "32px"
  "8": "40px"
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.text-on-brand}"
    rounded: "{rounded.md}"
    padding: "0 22px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.brand-hover}"
  button-primary-active:
    backgroundColor: "{colors.brand-active}"
  button-success:
    backgroundColor: "{colors.money-in-solid}"
    textColor: "{colors.surface-card}"
    rounded: "{rounded.md}"
    padding: "0 28px"
    height: "56px"
  button-danger:
    backgroundColor: "{colors.money-out-solid}"
    textColor: "{colors.surface-card}"
    rounded: "{rounded.md}"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink-body}"
    rounded: "{rounded.md}"
    height: "48px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.brand}"
    rounded: "{rounded.md}"
    height: "48px"
  button-disabled:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.ink-disabled}"
    rounded: "{rounded.md}"
  input:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.ink-strong}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "48px"
  input-prominent:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink-strong}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "48px"
  input-disabled:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.ink-disabled}"
    rounded: "{rounded.md}"
    height: "48px"
  input-message:
    textColor: "{colors.ink-subtle}"
  input-message-error:
    textColor: "{colors.money-out}"
  segment:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink-body}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "48px"
  segment-selected:
    backgroundColor: "{colors.brand-tint}"
    textColor: "{colors.brand}"
  toggle:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink-body}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "48px"
  toggle-track-on:
    backgroundColor: "{colors.brand}"
    rounded: "{rounded.full}"
  toggle-track-off:
    backgroundColor: "{colors.border-default}"
    rounded: "{rounded.full}"
  select:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.ink-strong}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "48px"
  hero-amount:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink-strong}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "64px"
  hero-amount-lg:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink-strong}"
    typography: "{typography.display-xl}"
    rounded: "{rounded.md}"
    padding: "0 22px"
    height: "104px"
  card:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink-body}"
    rounded: "{rounded.lg}"
    padding: "24px"
  badge:
    textColor: "{colors.ink-body}"
    rounded: "{rounded.full}"
    typography: "{typography.label}"
  invoice-total:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.text-on-brand}"
    typography: "{typography.display}"
  nav-rail:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.text-on-brand}"
    width: "264px"
  topbar:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink-body}"
    padding: "0 32px"
    height: "64px"
---

# Design System: Yomeya «يومية»

## Overview

**Creative North Star: "The Paper Ledger That Counts Itself."**

Yomeya should feel like a physical ledger (`دفتر`) a shopkeeper has trusted for years — warm, solid, calm — except this one does the arithmetic, watches the drawer, and never loses a page. It is *trustworthy equipment*, not a SaaS dashboard. The whole system is built for one man standing at a counter in uneven shop light: large type, a single question per screen, and the figure he came to see rendered bigger than anything else.

The surface is warm off-white "paper" (`#F7F1E6`) with clean white cards sitting on it, warm browned-gray ink for text, and exactly one brand accent — **ink indigo** (`#2C376B`), the blue-black of a fountain pen on a ledger page. Color is never decoration: three meanings (money in / money out / warning) carry green, red, and amber and nothing else does. Depth is the subtle lift of paper off a desk — soft, warm-tinted shadows and hairline borders — never glass, blur, or gradient.

This system explicitly rejects the modern app reflexes: **no startup gradients, no glassmorphism, no cold blue-gray slate neutrals, no decorative color, no illustration-heavy screens, no icon-only controls, no alarming/blaming tone, no fintech neon-on-dark.** If it could be mistaken for a generic Tailwind dashboard, it has failed.

**Key Characteristics:**

- Warm paper page, clean white cards, warm ink text — never cold slate.
- One brand accent (ink indigo); green/red/amber strictly semantic.
- Money is the hero: tabular Latin figures, forced LTR, 56–72px on the figures that matter.
- Full RTL, keyboard-first, large controls (48 / 56 / 64 / 104px) for 40–60-year-old hands.
- One fixed frame at one size: a 264px right rail and a 64px top bar that never move, on a 1366×768 floor.
- Flat by default; depth only from warm soft shadows + hairline borders.
- Calm, quick motion (120–260ms), no bounce, collapses to 0 under reduced-motion.

## Colors

**Warm Paper, Ledger Ink, Three Meanings.** A warm, paper-like palette anchored by one ink-indigo brand accent. Every foreground/background pair targets WCAG AA at 16px. **Author UI against the semantic names below, never the raw `green-600`-style scale.**

### Primary

- **Ink Indigo** (`brand`, #2C376B): the only brand accent. Sidebar, headers, primary non-money actions, and the current-invoice-row highlight. Reads as pen-ink on paper, deliberately distinct from green/red/amber. Hover **Indigo Hover** (#3A4684), pressed **Indigo Active** (#232C57); **Brand Tint** (#E2E5F2) and **Brand Wash** (#F0F2F9) for tinted backgrounds and the active row.

### Secondary — Money In (Green)

- **Money-In Green** (`money-in`, #166A3F text on paper / #1C8049 solid fills): cash sale, debt collection, opening deposit, "made money". Wash **#EEF8F0**, border #B8E0C5.

### Tertiary — Money Out (Red) & Warning (Amber)

- **Money-Out Red** (`money-out`, #A82E22 text / #C0392B solid): money out, debt overdue past 30 days, destructive actions (cancel invoice, delete). Wash **#FDEEEB**.
- **Warning Amber** (`warn`, #9C6209 text / #C17E12 icons): non-blocking warnings only — negative stock, selling below cost. Wash **#FDF7E8**. Amber informs; it never stops.

### Neutral

- **Page** (`page`, #F7F1E6): the warm off-white app background — "the page".
- **Card** (`surface-card`, #FFFFFF) and **Raised** (#FCFAF4): clean white surfaces lifted off the page.
- **Sunken** (`surface-sunken`, #EFE8D8): input fills and striped table rows.
- **Borders**: hairline **#E4DAC6** (subtle), **#D3C6AC** (default) — warm, never gray.
- **Ink text**: **#221E18** (strong), **#463F35** (body), **#6A6052** (muted), **#8C8170** (subtle), **#B3A992** (placeholder), **#CFC6B2** (disabled) — warm near-blacks, never blue-black.
- **Overlay scrim** (`overlay-scrim`, rgba(28,22,12,0.42)): the one modal backdrop, a warm near-black rather than a neutral black.

### Named Rules

**The Three Meanings Rule.** Color *is* meaning, so the owner reads the screen without thinking. GREEN = money in / success. RED = money out / overdue (>30 days) / destructive. AMBER = non-blocking warning. If a color is not carrying one of these three meanings, it does not appear. No decorative accent, ever.

**The One Ink Rule.** There is exactly one brand accent — ink indigo. It anchors the sidebar, headers, and primary *non-money* actions only. Money confirmations are green; destructive actions are red. The current invoice row is a light indigo wash plus a 3px leading accent border — a highlight, never a heavy fill.

**The Warm Paper Rule.** The page is warm off-white (#F7F1E6); cards are white; borders and sunken fills are warm paper tones; text is warm ink. Cold blue-gray slate/zinc neutrals and any gray-on-gray pairing below AA are forbidden. This extends to what the browser paints for you: a placeholder left at the UA default renders a cold gray on a warm fill, so `--text-placeholder` is set explicitly.

## Typography

**Two Families, One Job Each.**

**Display / Numeric Font:** IBM Plex Sans Arabic (fallback Cairo, system-ui) — every money and quantity figure, tabular + lining.
**Body / UI Font:** Cairo (fallback Segoe UI, system-ui) — all headings, labels, buttons, and body.
**Label Font:** IBM Plex Sans Arabic for numeric micro-labels and badges.

**Character:** Cairo is a warm, even humanist Arabic sans that reads as honest, friendly equipment; IBM Plex Sans Arabic gives money its own crisp, column-aligning voice. The pairing is two Arabic-first families split by job, not by decoration — no other family is permitted.

### Hierarchy

- **Display XL** (800, 72px, line-height 1.15): the day-close counted-cash figure (`--text-5xl`) — the largest figure in the product, and the only one above the invoice total. Always `.yomeya-num`.
- **Display** (800, 56px, 1.15): the running invoice total (`--text-4xl`), sized to read from two meters. Always `.yomeya-num`.
- **Headline** (700, 32px, 1.3): screen titles ("البيع"، "التقارير").
- **Title** (700, 26px, 1.3): section titles within a screen.
- **Numeric / Stat** (700, 40px, 1.15): big stat-card numbers on reports.
- **Body** (400, 18px default / 16px floor, 1.55): default UI text and inputs. 16px is the practical minimum; never lower.
- **Label** (600, 13px, +0.02em, IBM Plex Sans Arabic): badges and micro-labels **only** — never body text. Letter-spacing applies to Latin micro-labels; Arabic is never letter-spaced.

The full scale runs 13 / 14 / 16 / 18 / 21 / 26 / 32 / 40 / 56 / 72px (`--text-2xs` … `--text-5xl`). 14px (`--text-xs`) is for dense table meta only.

### Named Rules

**The Money-Is-the-Hero Rule.** The figure the owner came to see is the largest thing on screen. Every money/quantity figure uses `.yomeya-num`: IBM Plex Sans Arabic, `tabular-nums lining-nums`, `direction: ltr` + `unicode-bidi: isolate`, formatted `1,234.50 ج.م` with the suffix *after* the number. Columns of money always align; digits never reshape inside RTL.

**The 16px Floor Rule.** UI text never drops below 16px (`--text-sm`); default body is 18px. 13px (`--text-2xs`) is reserved for badges and micro-labels, and 14px (`--text-xs`) for dense table meta — both are forbidden as body, and both are forbidden for anything the owner must read to recover from a mistake (a field's hint or error sits at 16px). The audience is 40–60 in uneven light — there is no "elegant" small gray text here.

## Layout

**One fixed frame, one size.** The app is a shop-counter PC, not a responsive website: there is exactly one form factor, so the frame never reflows and there is no breakpoint ladder. A fixed **264px rail** (`--sidebar-width`) sits on the **right** (RTL) on the ink-indigo brand surface; a **64px top bar** (`--topbar-height`) runs across the remaining column carrying the page question, the live drawer balance, the backup pill, and the «مساعدة» help button. The rail's own header block is also 64px so its wordmark aligns exactly with the top bar's baseline. Rail padding is 24px inline (`--space-6`), the top bar 32px (`--space-7`).

Every screen root is a 24px-padded (`--space-6`) full-height box inside that frame, and resolves to one of four archetypes:

- **Ledger + rail** (`1fr 380px`): a detail pane beside a fixed 380px list rail — customers, suppliers, expenses. The detail is the wide side; the rail holds the total, the search, the tabs, and the list.
- **Rail + canvas** (`300px 1fr`): the sale screen — a 300px quick-grid rail, then the invoice table above the total panel.
- **Canvas + section rail** (`minmax(0, 1fr) 300px`): reports **and settings**. `minmax(0, …)` rather than `1fr` so a wide table scrolls inside its pane instead of forcing the grid open. The 300px rail lists the screen's named views (six reports; six settings sections) and exactly one opens at a time in the wide pane — the owner clicks once instead of scrolling a stack.
  - **Settings is the one screen with no root padding of its own.** Its vertical budget at the 768px floor is 640px after the top bar and `main`'s 32px inset; a second 24px inset spent 48px of that and pushed the sixth rail section under the fold. Its rail subtitles are likewise written to fit **one line** at 300px for the same reason.
- **Stat rows**: `1fr 1fr 1fr` (or `repeat(auto-fit, minmax(240px, 1fr))` on the day summary) for equal-weight figure cards, and explicit column tracks for dense ledger tables (`140px 1fr 150px 150px 170px 80px` on the drawer).

**Spacing** is an 8px grid with 4px half-steps: 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40px (`--space-1` … `--space-8`). 12px and 16px carry most inter-element gaps; 24px is the card and screen padding.

**Modals are a fixed width ladder**, never fluid: 400px (single-field — new customer, collect), 440px (adjust stock), 460px (payment), 480px (drawer movements, pickers), 520px (return), 560px (new item), 620px (the close card), 760px (the close summary). Each caps at `92vw` so nothing can exceed the window, and each centres with physical `left: 50%` + `translate(-50%, -50%)` — **not** the logical `inset-inline-start`, which resolves to `right` under the app's global `dir="rtl"` and does not compose with the physical transform.

The window floor is **1366×768** (`--min-viewport-w`, enforced as Electron's `minWidth`/`minHeight`); `--content-max` is 1440px.

### Named Rules

**The Fixed-Frame Rule.** The rail and the top bar are always present, always the same size, and never collapse, hide, or become a hamburger. The owner's spatial memory of where things are is worth more than any adaptive layout.

**The Internal-Scroll Rule.** The page body never scrolls — panes do. Any scrolling region is a flex/grid child with `minHeight: 0` and its own `overflowY: auto`, so the top bar, the rail, the action bar, and the total panel stay fixed while a list moves under them. At the 1366px floor the body must never scroll horizontally.

## Elevation & Depth

**Paper Lifted Off a Desk.** This system is **flat by default**. Depth comes only from soft, **warm-tinted** shadows (the shadow color tints toward ink, `rgba(40,32,20,…)`, never pure black) and hairline borders, so a card reads like a ledger page lifted slightly off a desk — never glass floating in space. There are no blurs, no glassmorphism, no transparency tiers.

### Shadow Vocabulary

- **`--shadow-xs`** (`0 1px 2px rgba(40,32,20,0.06)`): faintest lift.
- **`--shadow-sm`** (`0 1px 3px rgba(40,32,20,0.08), 0 1px 2px rgba(40,32,20,0.05)`): default card.
- **`--shadow-md`** (`0 4px 10px rgba(40,32,20,0.08), 0 1px 3px rgba(40,32,20,0.06)`): raised card.
- **`--shadow-lg`** (`0 12px 28px rgba(40,32,20,0.12), 0 4px 8px rgba(40,32,20,0.06)`): floating panels — dropdowns, the gate card.
- **`--shadow-modal`** (`0 24px 60px rgba(28,22,12,0.24), 0 8px 18px rgba(28,22,12,0.12)`): modals (deeper, darker ink tint).
- **`--shadow-inset`** (`inset 0 1px 2px rgba(40,32,20,0.07)`): sunken fields and both hero amount fields — the only *inward* depth in the system.
- **`--ring-focus`** (`0 0 0 3px rgba(77,90,160,0.45)`): the keyboard focus ring. A shadow, not an outline, so focus never shifts layout.
- **`--ring-danger`** (`0 0 0 3px rgba(192,57,43,0.35)`): the same ring on an invalid field.

### Named Rules

**The Paper-Lifted Rule.** A card = white surface + hairline border + `--shadow-sm`/`--shadow-md`. Shadow color always tints toward ink, never black. Blur, glass, and transparency are banned as decoration.

**The Calm-Motion, Obvious-Focus Rule.** Motion is 120–260ms (`--duration-fast`/`base`/`slow`) on `--ease-standard`, fades and small slides only — no bounce, no spring, no infinite loops, no shrink-scale; press is a 1px nudge down. All durations collapse to 0ms under `prefers-reduced-motion`. Because the product is keyboard-first, focus is always unmistakable: a 3px indigo ring, box-shadow based, never removed.

**The Ring-On-The-Control Rule.** A focus ring belongs to the thing the owner perceives as the control, which is not always the element that takes focus. A composed field focuses a borderless inner `<input>` sitting inside a 48px shell, so the ring goes on the **shell** (`.yomeya-field:has(input:focus-visible)`) and the inner element's own ring is suppressed — otherwise it draws a halo around the text line, *inside* the control. The same holds wherever a native control is expressed through a styled label: a choice control's radio or checkbox is a 1px clipped box, so the ring goes on `.yomeya-segment` / `.yomeya-toggle` and the input's own is suppressed — on the hidden box it would be invisible. The corollary is mechanical: **the stylesheet owns a shell's `box-shadow`**, because an inline value beats every rule and silently kills the ring.

## Shapes

Soft-cornered rectangles, and almost nothing else. The form language is a bound ledger: everything is a page, a row, or a field, with corners rounded just enough to feel handled rather than cut.

**The radius scale** is 4 / 6 / 10 / 14 / 20 / 999px (`--radius-xs` … `--radius-full`), assigned by role rather than by size:

- **10px (`md`)** — the default control: every button variant and size, every field shell, the total panel, quick-grid tiles, mode tabs.
- **14px (`lg`)** — containers: cards, modals, settings panels, the gate card.
- **6px (`sm`)** — inner chrome that sits *within* a control or container: F-key badges, dropdown result rows, the inline price cell, quick-amount chips.
- **999px (`full`)** — status pills, avatars, and the switch track + knob (see The Pills-Are-Status-Only Rule).
- **4px (`xs`) and 20px (`xl`)** — declared and currently unused. They are headroom at the two ends of the scale, not options to reach for: a new radius should be a deliberate system decision, not a local one.

In the shipped app the distribution is decisive — 10px on 41 surfaces, 14px on 31, 6px on 10, 999px on 10, and the other two on none. Two radii carry the product.

**Borders** are hairlines: 1px (`--border-width`) by default, 2px (`--border-width-strong`) for current-row and focus emphasis. A focused or invalid field thickens 1px → **1.5px** — a deliberate half-step, because a full 2px jump nudges the control's contents by half a pixel and the text visibly twitches.

**Circles** appear exactly twice: the 46×46 initial avatar on a ledger card and the 72×72 icon disc in an empty state. There are no capsule containers, no asymmetric or cut corners, no clipping masks, and no decorative geometry. The only directional shapes in the system are two accent bars — the 3px leading border on the active invoice row (`inset 3px 0 0 brand`) and the 4px bar on a toast — and both sit on the **inline-start** edge so they flip correctly with RTL.

### Named Rules

**The Two-Corner Rule.** Controls are 10px, containers are 14px. Those two values cover nearly the whole app; a third radius invented locally is drift, not design.

**The Pills-Are-Status-Only Rule.** `--radius-full` (999px) belongs to status pills and avatars — things that report state or identity — plus **one deliberate exception: the `Toggle`'s track and knob.** A capsule is the switch's universal form; a 10px-cornered switch would read as a mis-drawn button, and the switch reports state, which is what this radius has always meant. That exception is the whole list. A button, card, input, or container is never pill-shaped, however small it is.

## Components

Every interactive control is **labelled** — icon-only controls are forbidden anywhere in the app.

### Buttons

- **Shape:** soft 10px radius (`--radius-md`) on all variants and sizes; never pill-shaped.
- **Primary** (ink indigo, non-money actions): bg `brand`, text `text-on-brand`, no border; hover `brand-hover`, active `brand-active`. Padding `0 22px`, height 48px (md).
- **Success** (the canonical large payment button): bg `money-in-solid` green, white text; hover green-700, active green-800. Height 56px (lg), carries the **Enter** F-key badge.
- **Danger** (destructive — cancel invoice, delete): bg `money-out-solid` red, white text.
- **Secondary:** white surface, body text, 1px `border-default`. **Ghost:** transparent, brand text, hover `brand-wash`.
- **Sizes:** sm 40px / md 48px / lg 56px; 10px gap between leading icon, label, and trailing F-key badge.
- **Hover/Focus/Active:** per-variant color shift; press = `translateY(1px)`; disabled = `surface-sunken` bg + disabled ink + not-allowed cursor. Global `:focus-visible` shows the indigo ring.
- **Signature:** an optional trailing **F-key badge** (e.g. `كاش F2`, `آجل F3`, `خصم F4`) rendered in the number font at 0.78em, LTR — the keyboard-first POS affordance.

### Inputs / Fields

Every text, numeric, search, and hero field in the app wraps its control in the one **field shell** (`.yomeya-field`) — so focus, depth, and placeholder colour are identical everywhere, and there is exactly one place to change them.

- **Style:** 48px tall (`--control-md`), 10px radius. Default rests on a sunken fill (`surface-sunken`) carrying `--shadow-inset`, so it reads pressed into the paper; `prominent` mode flips to white with a hairline border and no inset.
- **Focus:** 1.5px solid `brand` border on any focus (mouse included), **plus the 3px indigo ring on the shell** — see The Ring-On-The-Control Rule. The ring is `:has(input:focus-visible)`, so pointer users get the border and keyboard users get both.
- **Error:** 1.5px solid `money-out-solid` border, the red `--ring-danger` ring on focus, `aria-invalid`, and the message wired through `aria-describedby` with `role="status"` — polite, never `alert`. An error **replaces** the hint in one description node, so a screen reader is never read both.
- **Message text:** hint and error sit at the **16px floor** (`--text-sm`). 14px is for dense table meta, never for the line the owner must read to recover.
- **Placeholders:** always `--text-placeholder` at `opacity: 1`. Set once in `components.css`; a placeholder can never be styled inline.
- **Numeric mode:** IBM Plex Sans Arabic, `direction: ltr`, left-aligned, tabular lining figures, `inputMode="decimal"`, with an optional trailing suffix slot (`ج.م`). Labels are owner questions in Egyptian Arabic (e.g. *"كام في الدرج دلوقتي؟"*).
- **Never `type="number"`** — its spinners let a mouse wheel silently edit a quantity while the owner is only scrolling. Constrain in the change handler instead.
- **Disabled:** sunken fill, `border-subtle`, disabled ink on both label and value, no inset, `not-allowed`.
- **Accessible name is mandatory.** A placeholder is not a label: it vanishes the moment he types. Every field carries a visible `label` or an `aria-label`.

### Choice controls (SegmentedChoice / Toggle / Select)

A raw `<input type="radio">`, `<input type="checkbox">`, or `<select>` paints cold Chromium chrome at the UA's ~13px on warm paper, at a target far under the 48px floor — so the three of them are **components, never native controls in a screen**. Each keeps the browser's semantics (group name, arrow keys, checked state, the OS dropdown) and replaces only the surface:

- **SegmentedChoice** — a two-or-three-way pick as native radios inside 48px labelled segments; the question is a real `<legend>` (the group's accessible name), the hint is wired with `aria-describedby`. Selected = `brand-tint` fill + 1.5px `brand` border + bold brand label; the others are white with a hairline. Equal-width segments, 8px apart.
- **Toggle** — one boolean as a 48px labelled row (`surface-raised`, hairline) with a 46×26 capsule track: `brand` when on, `border-default` when off, a 20px white knob carrying `--shadow-xs`. The knob travels on `inset-inline-start`, so it parks on the **right** (the RTL reading start) when off and moves left when on — a physical `left` would silently give the Latin direction. The label text is always visible; the hint sits **outside** the `<label>`, or it would be swallowed into the control's accessible name.
- **Select** — a native `<select>` in the shared 48px field shell with `appearance: none` and a chevron in the trailing slot, so the closed control matches every other field while the open list stays the OS dropdown the owner already knows. Its `<option>` ink is named explicitly (the OS would paint a system color on a warm app). While nothing is chosen the empty option names itself; when the field is **disabled** the reason lives in the hint, because disabled ink on the sunken fill is deliberately faint and that is the one line the owner must read.

### Search + Barcode (signature)

A **single combined field** that anchors the sale screen — it both searches item names and accepts barcode-scanner input; it must **never** be split into two inputs. Always full-width and `prominent`; Enter submits. Fixed `aria-label` "بحث أو باركود". The leading search mark sits in the shell's icon slot and the barcode mark in its trailing slot — both **in the flex row, never absolutely positioned**, so a long RTL item name can never run underneath the glyph.

### Search (SearchInput)

The one search treatment for every other search in the app (inventory, customers, suppliers, the customer picker, the return-invoice lookup) — a plain text field is not a search field:

- Leading `SearchGlyph`, so a search is recognisable as one without reading it.
- A labelled **clear button** in the trailing slot, shown only when there is a query, which resets it and **hands focus back** so typing continues. Without it, undoing a typo costs a select-all-delete.
- **Escape steps back inside the field** — it clears the query and stops immediate propagation, so it never reaches a surrounding modal's dismiss or the global cancel-sale shortcut. Once the field is empty, Escape passes through as normal. A caller with its own Escape ladder (the POS and purchase typeaheads) handles the key first and keeps it.
- Takes the whole query (`onQueryChange`), not a DOM event, so the field, the clear button, and Escape all reset it the same way. `role`/`aria-expanded`/`aria-controls` pass through for combobox callers.

### Hero amount field (signature)

The two largest money inputs — the cash tendered in the payment modal and the counted cash at day-close — are **one component**, sharing the field shell so they inherit the same ring:

- `md` = 64px shell (`--control-xl`) with a 32px figure (`--text-2xl`): «استلمت كام؟».
- `lg` = 104px shell (`--control-2xl`) with a **72px** figure (`--text-5xl`): the day-close count — deliberately larger than the 56px invoice total, because it is the figure the whole ritual turns on.
- The owner's question is a **real `<label>`**, not a floating caption. Figures are tabular lining, forced LTR, `inputMode="decimal"`, on `surface-raised` with `--shadow-inset`.
- The figure **flexes** rather than taking a fixed width, so a seven-digit count shrinks instead of pushing the label out of the shell.

### Cards / Containers

- **Corner:** 14px radius (`--radius-lg`) for cards and modals; 10px for controls.
- **Background:** white `surface-card` on the warm page; sunken areas use `surface-sunken`.
- **Shadow:** `--shadow-sm`/`--shadow-md` (see Elevation & Depth). **Border:** hairline `border-subtle`. **Padding:** 24px (`--space-6`).
- **Never nest cards.**

### Money (MoneyAmount — signature)

The money-rendering law: Latin tabular figures, thousands separators, always 2 decimals, `ج.م` suffix after the number at 0.62em, forced LTR via `unicode-bidi: isolate` even inside RTL. Tone `in` → green, `out` → red, default neutral; `showSign` prefixes +/−. Sizes map to type tokens; `xl` (56px) is the hero used by the total panel.

### Invoice Table + Total Panel (signature)

- **Invoice table:** RTL grid (`56px 1fr 140px 132px 148px` — # · الصنف · الكمية · السعر · الإجمالي), 56px rows striped between white and `row-stripe`. The **current row** gets an indigo wash (`row-active`) plus a 3px leading accent border (`inset 3px 0 0 brand`) — the signature focus cue. Line totals compute internally (qty × price). Optional per-row −/+ stepper (40px buttons) in the 140px qty column.
- **Total panel:** a giant panel on the ink-indigo brand surface directly beneath the table; the running total renders as a 56px MoneyAmount (weight 800, light figures on indigo), deliberately readable from two meters. Shows `عدد الأصناف: {n}` and a discount row only when discount > 0.

### Status: Badge, DebtAgeBadge, BackupPill

- **Badge:** 999px pill (one of the only pill elements), 13px label, soft-tinted by default; tones success / brand / warn / danger / neutral. Examples: `مدفوعة`, `آجل`, `قرب يخلص`, `خلص`.
- **DebtAgeBadge:** derives tone *and* Arabic copy from a debt age — >30 days → red `متأخر {n} يوم`; >7 → amber; else neutral. Drives the overdue signal on customer ledger cards.
- **BackupPill:** the core reassurance element ("بياناتي في أمان؟"), always visible in the top bar. Carries the one sanctioned emoji: `✅ آخر نسخة: {time}` (ok / green wash), `↻ بيتحفظ` (syncing / amber), `⚠️ محتاج نسخة` (stale / red — a nudge, not an error). The time span is always body-colored. **The amber syncing state is reserved and not emitted today:** both shipped destinations are local, so a copy is either fresh (ok) or overdue (stale); the state returns when an off-device destination does. The pill judges the local copy only. When a close's copy stayed on this PC (no stick in, or the stick refused it), step 2 of the close adds **one amber, polite `role="status"` line** under the pill saying so; the top bar never carries the USB state, so a shop without a stick is not nagged on every screen.

### Ledger Card (signature)

Speaks shop language for relationship direction: a **customer** → relation "ليك عند" + a green **سدّد** (collect) action; a **supplier** → relation "عليك لـ" + an indigo **ادفع له** (pay) action. 46×46 brand-tint initial avatar; customer cards surface the red overdue DebtAgeBadge past 30 days; a settled balance collapses to a green `مسدد` badge with no action. The card is clickable to open the statement, and the action button stops its own click from bubbling into that selection.

### Variant Picker (signature)

A per-cell stock matrix for "model" items (e.g. abayas): rows = sizes × columns = colors, each cell 76×56px with a live count. Three-state law: out (`خلص`, dim + disabled), low (amber wash + amber qty), in-stock (white, hover brand-wash). Only non-out cells are clickable.

### Payment Modal (signature)

The «استلمت كام؟» cash modal: the owner types the cash handed over and the modal computes `الباقي` (change) live. **Leaving the input empty signals exact payment.** Up to 4 quick-amount chips derived from the total and the [50,100,200,500] banknotes. Confirm "تمام البيعة" is the green success button (Enter F-key). Cash **at or above** the total confirms a cash sale (surplus shows as the green change line); cash **below** the total is allowed as a credit/mixed sale (`paidCash = min(received, total)`, the remainder becomes `onCredit`) **only once a customer is chosen** via the embedded `CustomerPicker` — otherwise confirm stays disabled and the shortfall shows red `ناقص`. The picker renders **inside** the dialog subtree: a body-portalled sibling is frozen by the dialog's `pointer-events` lock, and no z-index escapes it.

### Navigation

A fixed **264px right-side** sidebar (RTL) on the ink-indigo brand surface, with exactly the product's screens; each item is an **icon plus an Arabic label** (never icon-only), 20px icon. A 64px top bar always carries the live drawer balance and the backup pill. Active item uses a brand-tint wash with light text. Protected ("books") items carry a lock glyph while the books are locked; the public sale item never does.

### Toast & Empty State

- **Toast:** 380px, a 4px inline-start semantic color bar, `role="status"` (never `alert`) — deliberately non-blocking. The amber `warn` tone is the brand's signature reassuring nudge ("بتبيع بأقل من تمنها").
- **Empty state:** exactly **one** reassuring Egyptian sentence + exactly **one** CTA, with a fixed 72×72 brand-wash icon disc. Reassuring, never apologetic.

### Gate screens & shared shells

- **GateShell:** the full-viewport "gate" frame on the ink-indigo brand surface — a translucent-white wordmark chip («يومية») above a centered white card (`surface-card`, `--radius-lg`, `--shadow-lg`, 24px padding). The one alpha-on-brand exception (no token exists for translucent white on the brand surface). Shared by the **FirstRunWizard** (4-step onboarding, with a muted/brand step indicator and an amber `role="status"` "اكتب اسم المحل الأول" nudge — never red) and the **ActivationScreen**.
- **ActivationScreen** (three states on GateShell): *trial* — a day-count `Badge` (brand > 5 days, amber ≤ 5, red ≤ 1) + a full-width primary «فعّل البرنامج»; *activation* — the device code in a sunken LTR read-only field beside a locally-generated **QR** (bwip-js `data:` SVG, CSP-safe), a WhatsApp send CTA, and a paste-or-**import-file** license entry; verify failure is an **amber `role="status"`** callout, never red (a mistyped code is recoverable). *clock-rollback* — one sentence + «افحص تاني», `role="alertdialog"`, deliberately sparse.
- **HelpOverlay:** the F1 quick-help modal (built from tokens like the Payment Modal) — a bundled ≤60s video for the current screen, or an EmptyState with a WhatsApp CTA when no clip ships yet. Dismisses on Esc (shared hook) + close button + backdrop; labelled via `aria-labelledby`.
- **SettingsCard:** every settings panel (shop, PIN, backup, printer, license, updater, tools) renders in one shared card treatment — `surface-card`, `border-default`, `--radius-lg`, `--shadow-sm`, 24px padding, 20px column gap, a bold title `<h3>` + optional header aside (the backup status pill, the license/update state badge). It fills the section pane, capped at 720px. The title is an `h3` because the screen's two `h2`s are the rail heading and — on other screens — the screen title; the single page `h1` is always the top-bar question.
- **Settings screen:** a **safety strip** above the `minmax(0, 1fr) 300px` grid answers the screen's one question («بياناتي في أمان؟») before the owner clicks anything — the `BackupPill`, a license `Badge` (success activated / brand-to-red by trial days) and an update `Badge` (**brand, not amber**: a new version is information, not a warning). Each chip is a button that opens the section owning it, so the colour is an errand rather than decoration. Panels self-register into one of six sections and the pane is keyed on the active section, so a half-typed PIN or an open restore preview never bleeds into the next errand.
- **Destructive doors:** the one settings action that can lose today's work — restoring a backup — is kept off the benign row (its own block under a hairline, with the cost stated beside it) and behind a 520px modal that requires an explicit pick, shows the snapshot's manifest, and only then offers a **red** confirm. Taking a copy and replacing the book must never sit side by side as equals.
- **Overlay scrim:** all modal backdrops use the one `overlay-scrim` token (`rgba(28,22,12,0.42)`, warm near-black) — never a raw color.

## Do's and Don'ts

### Do:

- **Do** make the figure the owner came for the biggest thing on screen — running invoice total at 56px, day-close counted figure at 72px.
- **Do** render every money/quantity value in tabular lining figures on IBM Plex Sans Arabic, forced LTR (`unicode-bidi: isolate`), formatted `1,234.50 ج.م` with the suffix after the number.
- **Do** use semantic tokens only — `--money-in` / `--money-out` / `--warn`, `--surface-card`, `--text-body`, `--brand` — never raw scales (`--green-600`, `--paper-200`) and never raw hex/px in code.
- **Do** keep neutrals warm: page `#F7F1E6`, white cards, warm ink text (`#221E18` / `#463F35`) — and set the values a browser would otherwise default cold, like `::placeholder`.
- **Do** place the fixed 264px nav on the right with each item an icon **plus** an Arabic label, and keep the live drawer balance + backup pill in the 64px top bar at all times.
- **Do** size controls large for 40+ hands: 48px inputs/buttons, 56px payment actions, 64px quick-grid/F-key tiles, 104px for the day-close count; minimum window 1366×768.
- **Do** wrap every field in the shared shell and give it a real accessible name, a 16px message, and `aria-invalid` + `aria-describedby` when it errors.
- **Do** let the stylesheet own a field shell's `box-shadow`, and scroll panes rather than the page (`minHeight: 0` + `overflowY: auto`).
- **Do** show a 3px indigo focus ring on every focusable element and support the keyboard map (F1 help, F2 cash, F4 discount, F5 quick-sale, F8 return, F9 close, Esc, direct-type search, Enter, +/− qty; credit/mixed is reached via the payment modal, not a key). F1 also has a visible ghost «مساعدة» button in the top bar so help is discoverable without the key.
- **Do** write every empty state as one reassuring Egyptian sentence + one clear CTA, and make every screen answer exactly one question.
- **Do** correct mistakes with a reversing entry — financials are append-only; balances are cached inside the same atomic transaction.

### Don't:

- **Don't** break the three color meanings: GREEN = in/success, RED = out/overdue(>30d)/destructive, AMBER = non-blocking warning. Never use any of them decoratively or as a colored accent for prettiness.
- **Don't** use gradients, photographic/patterned/textured backgrounds, glassmorphism, backdrop blur, or any transparency tiers — flat warm paper; depth is only warm-tinted `--shadow-sm`/`--shadow-md` + hairline borders. The single allowed "texture" is the table row stripe.
- **Don't** use cold blue-gray neutrals or gray-on-gray — neutrals are warm browned grays; everything meets WCAG AA at 16px.
- **Don't** ship icon-only controls — every icon pairs with an Arabic label, everywhere, no exceptions.
- **Don't** use `type="number"` for a quantity, or leave a field without a label because it has a placeholder.
- **Don't** put a raw `<input type="radio">`, `<input type="checkbox">`, or `<select>` in a screen — reach for `SegmentedChoice` / `Toggle` / `Select`, which keep the native semantics and drop the cold sub-floor chrome.
- **Don't** put a focus ring on whichever element happens to take focus — it belongs on the control the owner perceives (see The Ring-On-The-Control Rule).
- **Don't** centre a modal with logical `inset-inline-start` — under `dir="rtl"` it resolves to `right` and will not compose with `translate(-50%, -50%)`. Use physical `left: 50%`.
- **Don't** let any accounting jargon reach the screen — never `مدين`/`دائن`/`قيد`/`تكلفة البضاعة المباعة`/`مسحوبات المالك`/`فروق نقدية`; use the shop-language dictionary in PRODUCT.md.
- **Don't** write copy in the corporate "the user" voice, in English, or with an alarming/blaming tone — warnings nudge ("بتبيع بأقل من تمنها"), they never block or scold.
- **Don't** use bounce, spring, parallax, or infinite-loop animation; motion is 120–260ms fades/small slides only, standard ease, collapsing to 0ms under `prefers-reduced-motion`; press is a 1px nudge down, never a shrink-scale.
- **Don't** make containers pill-shaped: `--radius-full` (999px) is for status pills and avatars **only**; cards/controls use 10px or 14px.
- **Don't** use emoji anywhere except the ✅/↻/⚠️ in the backup status pill; never in buttons, titles, or marketing copy.
- **Don't** use any `font-family` other than Cairo (UI) or IBM Plex Sans Arabic (numbers/data), and never go below the 16px UI floor (13px is badge/micro-label only, 14px table meta only).
