# design-reference — screenshot index

A **visual reference** of all 9 Yomeya screens and their key modals/states, captured from the throwaway click-through prototype at `design/ui_kits/yomeya-pos/`.

**Caveat — reference, not gospel:**

- These PNGs show **layout, flow, and voice**. They are NOT a source of truth for values.
- **Colours and design values come from `DESIGN.md`** (the tokens in §4) — do **not** eyedrop the PNGs.
- **Behaviour comes from `yomeya-product-plan.md`** (decisions ق-1…ق-23) — the prototype fakes its logic.
- On any conflict, the docs win. See `DESIGN.md` → **"Using This During Implementation"** for the ranked sources, precedence, and the build-then-verify workflow.

**Capture details:** viewport **1366×768**, **RTL**. These images are **committed** and **survive the eventual deletion of `design/`** — they are the frozen visual record.

---

## Base screens (one per app screen)

| File | Screen | State |
| --- | --- | --- |
| `01-sale-empty.png` | البيع (sale) | empty — «ابدأ بيعة جديدة» empty-state, 0.00 total, quick-grid visible |
| `05-inventory.png` | الأصناف والمخزون (inventory) | inventory list with عباية كلاسيك variant picker expanded (size×color grid) |
| `07-customers.png` | دفتر العملاء (customers) | customer list + «كشف حساب — الحاج سامي» statement open |
| `09-suppliers.png` | الموردون والمشتريات (suppliers) | suppliers list with purchase invoices history |
| `11-expenses.png` | المصروفات (expenses) | expenses list + «سجّل مصروف» form |
| `12-drawer.png` | الخزنة (drawer) | «الخزنة» full transaction ledger for today |
| `18-reports.png` | التقارير (reports) | «الأرباح والخسائر» P&L report — شهر مايو, 15,200 صافي |
| `21-settings.png` | الإعدادات (settings) | settings main — بيانات المحل, النسخ الاحتياطي, طابعة الإيصالات, الرقم السري |
| `23-lock-screen.png` | lock | PIN pad lock screen — empty, 4 grey dots |

## Modals & states

| File | Screen | State |
| --- | --- | --- |
| `02-sale-filled.png` | البيع (sale) | filled invoice — 3 items (شاي/سكر/زيت), 150.00 total |
| `03-sale-payment-modal.png` | البيع (sale) | PaymentModal open (F2) — «استلمت كام؟» 150.00 required, مظبوط مفيش باقي |
| `04-sale-payment-change.png` | البيع (sale) | PaymentModal — 200 entered, «الباقي للزبون 50.00 ج.م» change displayed |
| `06-inventory-new-item-modal.png` | inventory | «صنف جديد» modal open |
| `08-customers-new-modal.png` | customers | «عميل جديد» modal open |
| `10-suppliers-new-invoice.png` | suppliers | «فاتورة شراء جديدة» modal open |
| `13-drawer-withdraw-modal.png` | drawer | «سحب شخصي» modal open |
| `14-dayclose-step1.png` | تقفيل اليومية (day-close) | step 1 «المتوقع في الدرج» — system-calculated 3,240.00 |
| `15-dayclose-step2.png` | day-close | step 2 «عد الفلوس» — input 0.00, فرق 3,240.00 |
| `16-dayclose-step2-diff.png` | day-close | step 2 — count 3000 entered, «عجز 240.00 ج.م» shown in red |
| `17-dayclose-step3-summary.png` | day-close | step 3 «ملخص اليوم» — full day stats: 4,830 مبيعات, 1,140 ربح, 240 عجز |
| `19-reports-daily-summary.png` | reports | «ملخص اليوم» report — 4,830 مبيعات, 1,140 ربح |
| `20-reports-bestsellers.png` | reports | «الأكثر مبيعًا والأكثر ربحًا» — top sellers and top margin items |
| `22-settings-wizard.png` | settings | «معالج أول مرة» wizard open — step 1 of 4, اسم المحل input |
| `24-lock-screen-pin-entry.png` | lock | PIN pad — 3 digits entered, 3 white dots 1 grey |

---

**Not captured (by design):** a separate inventory variant-picker shot (the picker is already expanded in `05-inventory.png`); the drawer **deposit** («حطيت فلوس في الدرج») modal (the higher-value «سحب شخصي» modal was captured instead — both are drawer sub-modals); the day-close **زيادة** (surplus) state (the equivalent **عجز** deficit state in `16` covers the same design).
