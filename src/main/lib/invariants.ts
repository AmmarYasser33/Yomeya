// src/main/lib/invariants.ts
import { and, eq } from 'drizzle-orm'
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import { customers, suppliers, invoices, purchases, purchaseLines, invoiceLines, cashMovements, items, variants, stockAdjustments } from '../db/schema'
import { signedAmount, drawerBalance } from './cash-core'

export type InvariantViolation = {
  kind: 'drawer' | 'customer' | 'supplier' | 'unitQty'
  refId: number | null
  expected: number
  actual: number
}
export type InvariantResult = { ok: boolean; violations: InvariantViolation[] }

function sumAmount(rows: { amount: number | null }[]): number {
  return rows.reduce((s, r) => s + (r.amount ?? 0), 0)
}

export function checkInvariants(db: BetterSQLite3Database<any>, branchId: number): InvariantResult {
  const violations: InvariantViolation[] = []

  // drawer: the SQL-computed drawerBalance must equal a JS re-sum of the same movements via the
  // single-sourced signedAmount. Both derive direction from OUTFLOW_TYPES, so this catches any future
  // drift between the SQL CASE and the JS predicate.
  const drawerRows = db.select({ type: cashMovements.type, amount: cashMovements.amount })
    .from(cashMovements).where(eq(cashMovements.branchId, branchId)).all()
  const drawerJs = drawerRows.reduce((s, r) => s + signedAmount(r.type, r.amount ?? 0), 0)
  const drawerSql = drawerBalance(db, branchId).piastres
  if (drawerJs !== drawerSql) {
    violations.push({ kind: 'drawer', refId: null, expected: drawerJs, actual: drawerSql })
  }

  // customer: balance === Σ on_credit (signed sale/return) − Σ customer_payment
  for (const c of db.select().from(customers).all()) {
    const credit = db.select({ amount: invoices.onCredit }).from(invoices)
      .where(eq(invoices.customerId, c.id)).all()
    const pays = db.select({ amount: cashMovements.amount }).from(cashMovements)
      .where(and(eq(cashMovements.type, 'customer_payment'), eq(cashMovements.refKind, 'customer'), eq(cashMovements.refId, c.id))).all()
    const expected = sumAmount(credit) - sumAmount(pays)
    if (expected !== c.balance) violations.push({ kind: 'customer', refId: c.id, expected, actual: c.balance })
  }

  // supplier: balance === Σ purchase.on_credit − Σ supplier_payment
  for (const s of db.select().from(suppliers).all()) {
    const credit = db.select({ amount: purchases.onCredit }).from(purchases)
      .where(eq(purchases.supplierId, s.id)).all()
    const pays = db.select({ amount: cashMovements.amount }).from(cashMovements)
      .where(and(eq(cashMovements.type, 'supplier_payment'), eq(cashMovements.refKind, 'supplier'), eq(cashMovements.refId, s.id))).all()
    const expected = sumAmount(credit) - sumAmount(pays)
    if (expected !== s.balance) violations.push({ kind: 'supplier', refId: s.id, expected, actual: s.balance })
  }

  // unitQty: cached item.qty === Σ purchased base-qty − Σ sold base-qty + Σ returned base-qty ± Σ adjustments.
  // Lines store base-qty (savePurchase converts via toBaseUnit); invoice_lines.qty is signed by kind
  // (sale positive removes stock, return negative adds it back), so net stock delta from invoices is −Σ qty.
  for (const it of db.select().from(items).where(eq(items.branchId, branchId)).all()) {
    const bought = sumQty(db.select({ q: purchaseLines.qty }).from(purchaseLines).where(eq(purchaseLines.itemId, it.id)).all())
    const invoiced = sumQty(db.select({ q: invoiceLines.qty }).from(invoiceLines).where(eq(invoiceLines.itemId, it.id)).all())
    const adjusted = sumDelta(db.select({ d: stockAdjustments.qtyDelta }).from(stockAdjustments).where(and(eq(stockAdjustments.branchId, branchId), eq(stockAdjustments.itemId, it.id))).all())
    const expected = bought - invoiced + adjusted
    if (expected !== it.qty) violations.push({ kind: 'unitQty', refId: it.id, expected, actual: it.qty })
  }
  for (const v of db.select().from(variants).all()) {
    const bought = sumQty(db.select({ q: purchaseLines.qty }).from(purchaseLines).where(eq(purchaseLines.variantId, v.id)).all())
    const invoiced = sumQty(db.select({ q: invoiceLines.qty }).from(invoiceLines).where(eq(invoiceLines.variantId, v.id)).all())
    const adjusted = sumDelta(db.select({ d: stockAdjustments.qtyDelta }).from(stockAdjustments).where(eq(stockAdjustments.variantId, v.id)).all())
    const expected = bought - invoiced + adjusted
    if (expected !== v.qty) violations.push({ kind: 'unitQty', refId: v.id, expected, actual: v.qty })
  }

  return { ok: violations.length === 0, violations }
}

function sumQty(rows: { q: number | null }[]): number { return rows.reduce((s, r) => s + (r.q ?? 0), 0) }
function sumDelta(rows: { d: number | null }[]): number { return rows.reduce((s, r) => s + (r.d ?? 0), 0) }
