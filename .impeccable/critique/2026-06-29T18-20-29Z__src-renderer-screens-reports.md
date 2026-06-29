---
target: the reports page
total_score: 20
p0_count: 0
p1_count: 3
timestamp: 2026-06-29T18-20-29Z
slug: src-renderer-screens-reports
---
# التقارير (Reports) — Critique + Audit

**Headline:** The attached screenshots are the *design reference* (Plan-4 target), not what the code renders. The six report views ship as near-unstyled markup (bare `<section>`/`<h2>`/`<button>`/`<table>`, a few raw inline px). No cards, no row stripes, no rail polish, no month suffix, no amber insight badge exist in code. CLAUDE.md confirms: reports-restyle is "left for Plan 4 polish." This critique scores the shipped implementation; the design reference is the target.

## Anti-Patterns Verdict
- Design (screenshots): NOT AI slop — passes product slop test. Warm paper, ledger-ink indigo, money-as-hero, jargon-free shop-Arabic copy, plain-math P&L ladder.
- Detector `detect.mjs src/renderer/screens/reports` → `[]` (zero findings) — because there's almost no CSS to flag. The silence is the symptom, not a clean bill.
- Browser overlay: N/A (Electron renderer, not servable URL).

## Design Health Score (shipped implementation): 20/40 — Acceptable (low edge)
1 Visibility 2 — loading is bare text, active period never shown
2 Match real world 3 — excellent shop-Arabic, but cash statement prints raw English enum m.type
3 User control 2 — no period/month/range control; frozen at current month
4 Consistency 2 — StatCard on-system; P&L/TopItems/tables bare and divergent
5 Error prevention 3 — read-only surface
6 Recognition 2 — rail sub-questions help; active period invisible
7 Flexibility 1 — no period filter, no CSV trigger, no keyboard report-switch
8 Aesthetic/minimal 1 — unstyled views (design reference would be 4)
9 Error recovery 1 — q.data! non-null assertion, no error/retry state
10 Help/docs 3 — per-report sub-questions are effective inline help

## Audit Health Score (5 dims): 12/20 — Acceptable
1 Accessibility 2 — rail button+aria-current good; tables lack scope/caption; raw enum; loading not announced
2 Performance 3 — in-process day bucketing intentional, fine at scale
3 Responsive 2 — fixed 1fr/300px + raw px; long names overflow unstyled tables
4 Theming 2 — shared components tokenized; report views use raw inline px, no tokens
5 Anti-patterns 3 — no AI slop; nit: design amber insight badge bends three-meanings rule

## Priority Issues
- [P1] Reports screen unstyled — design system not applied (ReportsScreen, ReportRail, MonthlyPnlReport, TopItemsReport). Bare tables, run-together rail, no cards. Fix: Plan-4 restyle to card pattern + styled rail + P&L net highlight + striped/aligned tables. → $impeccable layout, $impeccable polish
- [P1] No period selector — store has period/setPeriod but nothing renders a control; frozen at current month. Violates "did I make money last month? in 3 clicks." Fix: month/range picker driving setPeriod, echo period in headings. → $impeccable shape, $impeccable layout
- [P1] Cash statement prints raw English enum m.type (CashStatementReport.tsx:20). Violates zero-English/i18n invariant; reports.cash has no types map (drawer ledger already solved this). Fix: exhaustive Record<Movement['type'],TKey>. → $impeccable clarify
- [P2] CSV export built but unreachable — reports.export i18n + exportCsv procedure exist; no button calls it; only Low-stock has window.print(). Fix: export action in header. → $impeccable shape
- [P2] No error state; loading is bare text — every report does isLoading text then q.data!. Failed query = blank/crash, no retry, contradicts skeleton guidance. Fix: skeleton + gentle error/retry. → $impeccable harden

## Persona Red Flags
- Hag Sami: shipped screen gives unstyled tables + run-together rail; can't pick last month (the comparison he came for); cash statement shows English he can't read.
- Sam (a11y/low-vision): focus ring + 16px floor respected; tables lack scope/caption; loading swap not announced; no row stripe for tracking; raw enum.
- Riley (stress): long names overflow bare tables; q.data! blows up on query error.

## Minor Observations
- [P3] P&L heading lacks month context (folds into period work).
- [P3] Design amber "مش نفس القائمة!" badge bends three-meanings rule; use neutral/brand tone.
- [P3] Raw inline gap:16/padding:24/300px should be tokenized.
- Day-summary StatCards already render close to reference — component layer is ready.

## What's Working
1. Copy is right — warm shop-Arabic, zero ledger jargon.
2. IA correct — six one-question reports + persistent rail, low cognitive load.
3. Component foundation (StatCard/MoneyAmount/Badge/EmptyState) on-token; restyle is assembly not invention.

## Questions to Consider
- Default P&L to last month rather than current half-finished one?
- Group cash statement by business-day with daily subtotals?
