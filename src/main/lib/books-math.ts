import { roundHalfUp } from './money'

export function splitMixedPayment(
  total: number,
  paidCash: number,
): { paidCash: number; onCredit: number } {
  if (paidCash < 0 || paidCash > total) throw new Error('paidCash out of range')
  return { paidCash, onCredit: total - paidCash }
}

// قرش integer weighted-average; qty<=0 means the old stock cannot dilute the cost,
// so the incoming cost takes over entirely (also avoids divide-by-zero/negative).
export function weightedAvg(
  oldQty: number,
  oldAvg: number,
  inQty: number,
  inCost: number,
): number {
  if (oldQty <= 0) return inCost
  return roundHalfUp((oldQty * oldAvg + inQty * inCost) / (oldQty + inQty))
}

export function toBaseUnit(
  qty: number,
  lineTotal: number,
  bulkFactor: number | null,
): { qtyBase: number; unitCostBase: number } {
  const factor = bulkFactor && bulkFactor > 1 ? bulkFactor : 1
  const qtyBase = qty * factor
  return { qtyBase, unitCostBase: roundHalfUp(lineTotal / qtyBase) }
}

// No per-invoice allocation table exists in v1: a collection is one customer_payment movement
// against customers.balance. Aging is RECONSTRUCTED from the credit-invoice stream + the payment
// lump, oldest-first. Return invoices carry negative on_credit (a negative charge) and so shrink
// the lump exactly as a payment does — keeping aging consistent with the balance invariant.
export function reconstructAging(
  creditInvoices: { id: number; createdAt: number; onCredit: number }[],
  payments: { amount: number }[],
): { invoiceId: number; createdAt: number; outstanding: number }[] {
  const charges = creditInvoices
    .filter((inv) => inv.onCredit > 0)
    .sort((a, b) => a.createdAt - b.createdAt)
  const returns = creditInvoices
    .filter((inv) => inv.onCredit < 0)
    .reduce((s, inv) => s + -inv.onCredit, 0)
  const paid = payments.reduce((s, p) => s + p.amount, 0)
  let lump = paid + returns // total credit already discharged
  const out: { invoiceId: number; createdAt: number; outstanding: number }[] = []
  for (const inv of charges) {
    if (lump >= inv.onCredit) {
      lump -= inv.onCredit
      continue
    }
    const outstanding = inv.onCredit - lump
    lump = 0
    out.push({ invoiceId: inv.id, createdAt: inv.createdAt, outstanding })
  }
  return out
}

const AGE_MS_PER_DAY = 86_400_000

export function customerAgeDaysFrom(
  openInvoices: { createdAt: number }[],
  nowMs: number,
): number {
  if (openInvoices.length === 0) return 0
  const oldest = openInvoices.reduce((m, inv) => Math.min(m, inv.createdAt), Infinity)
  return Math.floor((nowMs - oldest) / AGE_MS_PER_DAY)
}
