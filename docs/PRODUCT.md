# Product

## Register

product

## Users

The whole product answers to **one person: the shop owner himself**, synthesized as **«الحاج سامي» (Hag Sami)**.

- **48 years old**, runs a houseware shop in Faisal, open 10am–11pm, works the counter himself almost all day. He is cashier, manager, and accountant at once.
- **Not a computer person.** There's a PC in the shop "to run the cameras"; he rarely touches it otherwise. He keeps a paper debt book (`دفتر سلف`) with 30+ names and holds the prices of ~80% of his stock in his head.
- **Job to be done:** ring up the common sale (2–3 cash items) faster than a calculator, know who owes him what, and at the end of the night close the day and learn whether he made money.
- **Definition of success:** *"أقفل يومي في ٥ دقايق وأنا متطمّن"* (close my day in 5 minutes, reassured).
- **Deepest fear:** *"لو الجهاز باظ، حساباتي تروح فين؟"* (if the machine dies, where do my accounts go?).
- **Context of use:** standing at a counter, uneven shop light, 40–60-year-old eyes, frequent power cuts, a keyboard within reach, no internet assumed.

A secondary persona — Mostafa, 29, phone-accessory shop, tech-comfortable — is **explicitly not** the design target. The rule: **if Hag Sami can use a screen without explanation, Mostafa will fly.** Every decision is tested against one question — *does this make day one easier or harder?*

## Product Purpose

**Yomeya («يومية»)** is an Arabic-first, fully-offline Windows desktop POS plus simplified bookkeeping app for small Egyptian retail shops — **single branch, single owner-operator, no VAT in v1.**

The pitch: *"دفتر صاحب المحل — بس بيحسب لوحده، وعمره ما بيضيع"* (the shopkeeper's ledger that does the math itself and never gets lost).

It is **not** a mini-ERP. It is a digital version of how the owner already thinks: a drawer with cash, a shelf with goods, a book with names, and an end-of-day close. It deliberately does six things and does them right:

1. **Sells** (cash / credit / mixed).
2. **Tracks stock** — simple items and model/variant items (size × color).
3. **Keeps the customer debt book** ("ليك عند فلان").
4. **Keeps the supplier book** ("عليك لفلان") + purchases at weighted-average cost.
5. **Records expenses** and the daily close.
6. **Tells the owner whether he made money.**

The strategic bet: **simplicity is the competitive advantage, not a deficiency.** Competitors win on feature-comparison tables; Yomeya wins in the first week of use. Correct double-entry bookkeeping runs underneath, but **not one accounting term ever reaches the screen.**

**Success metric (North Star):** the share of shops that perform a daily close 6 of the last 7 days (proof it became a habit, not a trial) — with the common sale logged in under 5 seconds, *"did I make money last month?"* answered in under 3 clicks, and zero data-loss incidents.

## Brand Personality

**Calm. Trustworthy. Plain-spoken.** The feel of *trustworthy equipment* — a machine you bought for the shop — not software you subscribe to. Warm and reassuring, like a helper standing next to the owner. Never corporate, never clever. It speaks the shopkeeper's own Egyptian-colloquial language and quietly does the hard math so he can stop worrying.

**The voice is the product.** It is **Egyptian colloquial Arabic (مصري)**, warm, reassuring, and completely free of accounting jargon. The screen speaks the shopkeeper's language; correct bookkeeping happens silently underneath.

- **Talk TO the owner**, familiar second person, like a trusted helper: *"استلمت كام؟"*, *"بعت «شاي» ٦ مرات النهارده — تحب نسجله كصنف؟"*. Never the corporate "the user", never English-translated UX copy.
- **Reassure, don't alarm.** Warnings are gentle, non-blocking nudges, never stop signs. Errors are stated plainly with the fix.
- **Blame-free always.** Cash shortfalls, returns, below-cost sales are recorded *"من غير لوم"* (without blame). The goal is knowing, not judging.
- **Verb-first for actions** (Arabic has no case): سدّد، ادفع له، تقفيل اليومية.
- **Numbers speak Latin** 0–9 with thousands separators and the `ج.م` suffix *after* the number: `1,234.50 ج.م` (the real Egyptian counter standard). `ج.م` is text, never an icon.
- **Arabic guillemets «»** for product and proper names: «يومية»، «شاي العروسة».
- **Emoji only functionally** in operational status (✅ in the backup pill) — never in buttons, titles, or marketing copy.

**Shop language, never ledger language** — the binding translation dictionary:

| Say (on screen) | Never say | Means |
|---|---|---|
| الدرج / الخزنة | حساب النقدية | cash account |
| ليك عند فلان | مدين / ذمم مدينة | accounts receivable |
| عليك لفلان | دائن / ذمم دائنة | accounts payable |
| تمن البضاعة | تكلفة البضاعة المباعة | COGS |
| ربح البضاعة | مجمل الربح | gross profit |
| الصافي بعد المصاريف | صافي الربح | net profit |
| سحب شخصي | مسحوبات المالك | owner's draw |
| العجز / الزيادة | فروق نقدية | cash over/short |

## Anti-references

What Yomeya must **never** look or sound like:

- **No startup / SaaS gradients** — flat warm paper only; never a purple-to-blue hero wash or a gradient button.
- **No glassmorphism** — no frosted panels, no backdrop blur, no transparency tiers; depth comes only from soft warm shadows and hairline borders.
- **No decorative color** — green/red/amber are strictly semantic (in / out / warning); never a colored accent for prettiness.
- **No illustration-heavy screens** — almost no imagery by design; no hero spot-illustrations, no empty-state mascots, no decorative SVG scenes. The wordmark and clean type carry the brand.
- **No corporate "the user" voice** — no neutral product-speak, no English UX copy; talk to the owner directly.
- **No alarming or blaming tone** — no red flashing "ERROR", no scolding for a shortfall, return, or below-cost sale. Warnings nudge; they never stop.
- **No cold blue-gray neutrals** — never the default Tailwind slate/zinc gray-on-gray dashboard look; neutrals are warm browned grays on a warm off-white page.
- **Not a feature-dense ERP** — no permissions matrices, no nested submenus, no gray disabled "coming soon" buttons, no ledger language on screen.
- **No icon-only controls** — every icon pairs with an Arabic label, everywhere, no exceptions.
- **No fintech-dashboard aesthetic** — no neon-on-dark, no dense KPI tile walls, no animated number tickers, no glossy stock photography of money/handshakes.

## Design Principles

1. **Hag Sami first.** The design answers to a 48-year-old non-computer shop owner, not the tech-savvy minority. Every decision is judged by one test: *does this make day one easier or harder?* If a thing needs an accounting explanation, rename it or remove it.
2. **Screen = one question.** Each screen answers exactly ONE question in the owner's head (البيع → "I want to sell now"; التقارير → "am I making money or losing?"). If a screen answers two, it splits. Titles and empty states echo that question.
3. **Money is the hero.** The figure the owner came to see is the largest thing on the screen — the running invoice total reads from two meters, the day-close counted figure is larger still. All money is tabular lining figures, forced LTR, with `ج.م` after the number.
4. **Reassure, don't alarm.** The system continuously calms: the live drawer balance and backup status (*"✅ آخر نسخة: النهارده ١٠:٤٢م"*) are always on screen. Warnings are gentle and non-blocking; errors state the fix. The product's job is to answer his fear that the machine might eat his accounts.
5. **Blame-free and append-only.** Shortfalls, returns, below-cost sales, shrinkage are all recorded without scolding. Mistakes are corrected with a reversing entry like a real ledger, never an edit — protecting both the numbers and the owner's trust.

## Accessibility & Inclusion

- **WCAG AA at a 16px base**, calibrated for a primary audience aged 40–60 reading in uneven, variable shop light. Type floor is a hard **16px** (`--text-sm`); default body **18px** (`--text-md`). 13px (`--text-2xs`) is allowed **only** for badges/micro-labels, never body. No gray-on-gray, no sub-16px UI text.
- **Keyboard-first.** Every action has a key (direct-type search, Enter to add, +/− for qty, F2 cash, F4 discount, F5 quick-sale, F8 return, F9 close-day, Esc cancel; credit/mixed sale is reached through the payment modal — tender below the total, then pick a customer — not a dedicated key). Focus must always be obvious — a clear **3px indigo focus ring** on every focusable element, never removed.
- **Full RTL.** `dir="rtl"`, the fixed nav sits on the **right** (264px), logical inline-start/end properties throughout. All money/quantities are isolated LTR (`unicode-bidi: isolate`) with tabular lining figures so columns align and digits never reshape.
- **Color is never the only signal.** The three meanings (in / out / warning) are reinforced by sign, label, icon, and position, so a colorblind owner reads the screen the same way (green-700 / red-700 / amber-700, all AA on paper).
- **Large targets** for 40+ hands and eventual touch: inputs/buttons 48px (≥44px target), payment actions 56px, quick tiles 64px.
- **Honor `prefers-reduced-motion`** — all durations collapse to 0ms; motion is never required to understand state.
- **i18n-ready** — text lives in a separate dictionary (`i18n/ar.ts`); layout tolerates ~+30% string growth for eventual English/LTR. Minimum window **1366×768**; the page body must never require horizontal scrolling at that size.
