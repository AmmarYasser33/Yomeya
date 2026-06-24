import type { openDb } from '../../src/main/db/client'
import {
  customers, suppliers, items, variants,
  invoices, invoiceLines, purchases, purchaseLines,
  cashMovements, stockAdjustments,
} from '../../src/main/db/schema'

type Db = ReturnType<typeof openDb>

// Fixed clock: all timestamps are explicit unix-ms so business_date is deterministic.
// 2026-05-05 12:00 Cairo, 2026-05-25 12:00 Cairo, etc. (Cairo = UTC+2 in May/EEST).
const MAY_05_2026 = Date.UTC(2026, 4, 5, 10, 0)   // 12:00 Cairo
const MAY_25_2026 = Date.UTC(2026, 4, 25, 10, 0)
const JUN_18_2026 = Date.UTC(2026, 5, 18, 10, 0)  // "today-ish" for aging math

export const FIXTURE = {
  todayMs: JUN_18_2026,
  oldCreditMs: MAY_05_2026,    // > 30 days before JUN_18 → red aging
  recentCreditMs: JUN_18_2026, // 0 days
}

export function seedReportsFixture(db: Db): void {
  // base seed already inserted branch id 1; customers/suppliers carry no branch_id.
  // Customer balances are the cached truth and equal Σ on_credit charges − Σ customer_payment
  // (return invoices' negative on_credit count as negative charges):
  //   customer 1 = sale#2 on_credit 30000 (no payment, no return) = 30000.
  //   customer 2 = sale#3 on_credit 15000 + return#5 on_credit −5000 = 10000.
  db.insert(customers).values([
    { id: 1, name: 'الحاج سامي', balance: 30000 },   // 300.00 ج.م still owed (old)
    { id: 2, name: 'أم خالد', balance: 10000 },       // 100.00 ج.م after a partial credit return
  ]).run()
  db.insert(suppliers).values([{ id: 1, name: 'مخزن النور', balance: 0 }]).run()

  // items: two simple (one low-stock), one model with a low-stock variant.
  // qty baked to satisfy: qty = Σ purchase − Σ net-sold + Σ adjustments.
  db.insert(items).values([
    { id: 1, branchId: 1, name: 'شاي العروسة', searchName: 'شاي العروسه', type: 'simple', unit: 'علبة', price: 4000, costAvg: 3000, qty: 0, reorderLevel: 5 },   // no movement → 0; ≤5 → low
    { id: 2, branchId: 1, name: 'رز الضحى', searchName: 'رز الضحي', type: 'simple', unit: 'كيس', price: 13500, costAvg: 10000, qty: 7, reorderLevel: 5 }, // 10 purchased − 2 sold − 1 damaged = 7
    { id: 3, branchId: 1, name: 'عباية كلوش', searchName: 'عبايه كلوش', type: 'model', unit: 'قطعة', price: 0, costAvg: 0, qty: 0, reorderLevel: 0 },
  ]).run()
  db.insert(variants).values([
    { id: 1, itemId: 3, size: '54', color: 'أسود', costAvg: 20000, qty: -1, reorderLevel: 3 }, // 0 purchased − 1 sold = −1; ≤3 → low
    { id: 2, itemId: 3, size: '56', color: 'كحلي', costAvg: 20000, qty: 8, reorderLevel: 3 },  // 8 purchased − 0 sold = 8; >3 → not low
  ]).run()

  // a purchase (cash) that stocks item 2 (10×10000) AND variant 2 (8×20000) — supplier paid cash, no credit.
  db.insert(purchases).values({ id: 1, branchId: 1, no: 1, supplierId: 1, total: 260000, paidCash: 260000, onCredit: 0, createdAt: MAY_05_2026 }).run()
  db.insert(purchaseLines).values([
    { id: 1, purchaseId: 1, itemId: 2, qty: 10, unitCost: 10000, total: 100000 },
    { id: 2, purchaseId: 1, variantId: 2, qty: 8, unitCost: 20000, total: 160000 },
  ]).run()
  db.insert(cashMovements).values({ branchId: 1, type: 'purchase_cash', amount: 260000, refKind: 'purchase', refId: 1, createdAt: MAY_05_2026 }).run()

  // opening deposit (cash in)
  db.insert(cashMovements).values({ branchId: 1, type: 'opening_deposit', amount: 50000, createdAt: MAY_05_2026 }).run()

  // SALE #1 — cash, MAY_25: 1× رز at 13500 (cost 10000) + quick-sale line cost 0.
  db.insert(invoices).values({ id: 1, branchId: 1, no: 1, kind: 'sale', subtotal: 16000, total: 16000, paidCash: 16000, onCredit: 0, createdAt: MAY_25_2026 }).run()
  db.insert(invoiceLines).values([
    { invoiceId: 1, itemId: 2, qty: 1, unitPrice: 13500, unitCost: 10000, total: 13500 },
    { invoiceId: 1, description: 'بيع متنوع', qty: 1, unitPrice: 2500, unitCost: 0, total: 2500 }, // quick sale, cost 0
  ]).run()
  db.insert(cashMovements).values({ branchId: 1, type: 'sale_cash', amount: 16000, refKind: 'invoice', refId: 1, createdAt: MAY_25_2026 }).run()

  // SALE #2 — credit (old), MAY_05 to customer 1: 1× تشكيلة 54 at 30000 (cost 20000), fully on credit.
  db.insert(invoices).values({ id: 2, branchId: 1, no: 2, kind: 'sale', customerId: 1, subtotal: 30000, total: 30000, paidCash: 0, onCredit: 30000, createdAt: MAY_05_2026 }).run()
  db.insert(invoiceLines).values({ invoiceId: 2, variantId: 1, qty: 1, unitPrice: 30000, unitCost: 20000, total: 30000 }).run()

  // SALE #3 — credit (recent), JUN_18 to customer 2: 1× رز at 15000 (cost 10000).
  // Its line is flagged provisional_cost = 1 (cost snapshot taken at stock ≤ 0) so reports surface
  // a provisional-cost note WITHOUT distorting the totals (the cost figure is still the real 10000).
  db.insert(invoices).values({ id: 3, branchId: 1, no: 3, kind: 'sale', customerId: 2, subtotal: 15000, total: 15000, paidCash: 0, onCredit: 15000, createdAt: JUN_18_2026 }).run()
  db.insert(invoiceLines).values({ invoiceId: 3, itemId: 2, qty: 1, unitPrice: 15000, unitCost: 10000, total: 15000, provisionalCost: 1 }).run()

  // RETURN #4 on sale #1 (JUN_18) — quick-sale line returned (mirrors negative). cash out via return_refund (positive amount).
  db.insert(invoices).values({ id: 4, branchId: 1, no: 1, kind: 'return', refInvoiceId: 1, subtotal: -2500, total: -2500, paidCash: -2500, onCredit: 0, createdAt: JUN_18_2026 }).run()
  db.insert(invoiceLines).values({ invoiceId: 4, description: 'بيع متنوع', qty: -1, unitPrice: 2500, unitCost: 0, total: -2500 }).run()
  db.insert(cashMovements).values({ branchId: 1, type: 'return_refund', amount: 2500, refKind: 'invoice', refId: 4, createdAt: JUN_18_2026 }).run()

  // RETURN #5 — partial CREDIT return for customer 2 (JUN_18): a 5000 credit note (description line, cost 0).
  // It carries onCredit −5000 (reduces the credit owed, no cash leg) so aging must net a negative charge.
  db.insert(invoices).values({ id: 5, branchId: 1, no: 2, kind: 'return', refInvoiceId: 3, customerId: 2, subtotal: -5000, total: -5000, paidCash: 0, onCredit: -5000, createdAt: JUN_18_2026 }).run()
  db.insert(invoiceLines).values({ invoiceId: 5, description: 'مرتجع جزئي', qty: -1, unitPrice: 5000, unitCost: 0, total: -5000 }).run()

  // expense (JUN_18) + owner draw (JUN_18)
  db.insert(cashMovements).values({ branchId: 1, type: 'expense', amount: 9300, expenseCategory: 'electricity', note: 'كهربا', createdAt: JUN_18_2026 }).run()
  db.insert(cashMovements).values({ branchId: 1, type: 'owner_draw', amount: 6500, note: 'مصروف بيت', createdAt: JUN_18_2026 }).run()

  // stock adjustment — damage of 1× رز at cost 10000 → value_delta = −10000 (shrinkage loss 10000).
  db.insert(stockAdjustments).values({ branchId: 1, itemId: 2, qtyDelta: -1, unitCostSnapshot: 10000, valueDelta: -10000, reason: 'damage', note: 'اتكسر', createdAt: JUN_18_2026 }).run()
}
