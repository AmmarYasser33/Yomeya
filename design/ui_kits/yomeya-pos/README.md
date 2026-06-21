# Yomeya POS — UI kit

A high-fidelity, interactive recreation of the Yomeya desktop app — **all 9 screens** from the product plan, each answering its one question. It composes the design-system primitives; it does not re-implement them.

## Run it

Open `index.html`. It is self-contained (loads React, Babel and Lucide from CDN; the design-system primitives are inlined in `lib.jsx`). Min design width **1366px** (the Electron window floor).

## What's interactive

- **البيع** — add items from the quick-grid or the search/barcode field (unknown text → "بيع سريع"); `+`/`-` adjust the current row; **F2** opens «استلمت كام؟» with live change calc — leaving «المستلم» empty means exact cash, so **F2 → Enter** closes the common sale; **F3** credit, **F4** discount, **F5** quick sale, **F8** opens the مرتجع modal (pick from recent invoices, qty chips, refund from the drawer), **Esc** cancel.
- **الأصناف والمخزون** — searchable items table with stock badges (متوفر / قرب يخلص / خلص / سالب), the abaya "model" row expanding to its size×color VariantPicker — and a working **صنف جديد** modal (name + sell price required only; live amber below-cost nudge) that adds to the table.
- **دفتر العملاء** — balances sorted largest-first, debt-aging badges, full statement per customer with running balance; "سدّد" settles and writes the green line; **عميل جديد** modal adds a zero-balance page.
- **الموردون والمشتريات** — supplier balances with "ادفع له"; **مورد جديد** and **فاتورة شراء جديدة** modals — the purchase computes the on-credit remainder live and updates the supplier's balance + the invoice log.
- **المصروفات** — working quick-entry (amount + category chips + note) that prepends to today's list.
- **الخزنة** — the source of truth: every movement with its reason, running balance per line; **إيداع** and **سحب شخصي** modals actually write movements and move the totals.
- **تقفيل اليومية (F9 من أي مكان)** — the full 3-step ritual: expected → count (live مطابق/عجز/زيادة with blame-free reason) → day summary + auto backup + carry-over.
- **التقارير** — the six fixed reports, switchable: ملخص اليوم، الأرباح والخسائر، الأكثر مبيعًا/ربحًا، النواقص، الديون وأعمارها، كشف الخزنة.
- **الإعدادات** — the 3-copy backup status with restore & restore-drill, shop data, printer, the PIN toggle — and **معالج أول مرة**: the 4-step first-run wizard (المحل ← الخزنة ← الأصناف ← النسخ).
- **شاشة القفل** — "اقفل الشاشة" at the sidebar bottom opens the ink-blue PIN pad (clicks or keyboard digits; any 4 digits unlock in the prototype). البيع مفتوح دايمًا — "كمّل بيع — من غير الرقم" drops into a sale-only mode: selling works, the other nav items show a small lock glyph, and opening any of them brings the PIN pad back.

## Files

- `index.html` — app shell: RTL frame, right sidebar + main column, screen routing, global F9.
- `shared.jsx` — `Icon` (Lucide wrapper), `Panel`, `Tbl`, `Num`, `Modal`, `YOMEYA_CATALOG`, `NAV_ITEMS`.
- `Sidebar.jsx` / `TopBar.jsx` — frame components (nav states are CSS-class driven via `.yk-nav` in index.html).
- `LockScreen.jsx` — the PIN lock overlay; `FirstRunWizard.jsx` — the 4-step onboarding (opened from Settings).
- `SaleScreen.jsx`, `InventoryScreen.jsx`, `CustomersScreen.jsx`, `SuppliersScreen.jsx`, `ExpensesScreen.jsx`, `DrawerScreen.jsx`, `DayCloseScreen.jsx`, `ReportsScreen.jsx`, `SettingsScreen.jsx` — one file per screen.
- `lib.jsx` — design-system primitives inlined for standalone use. **Regenerate** if the source components in `/components` change.

## Coverage

Composes: `Button`, `Input`, `SearchBarcodeInput`, `QuickGrid`, `InvoiceTable`, `TotalPanel`, `PaymentModal`, `VariantPicker`, `LedgerCard`, `Toast`, `EmptyState`, `BackupPill`, `MoneyAmount`, `Badge`, `DebtAgeBadge`, `StatCard` — every primitive in the system. Specified in `uploads/yomeya-product-plan.md` §7.
