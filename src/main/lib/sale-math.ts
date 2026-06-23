import { roundHalfUp } from './money'

export function lineSubtotal(qty: number, unitPrice: number): number {
  return qty * unitPrice
}

export function invoiceSubtotal(lines: { qty: number; unitPrice: number }[]): number {
  return lines.reduce((sum, l) => sum + lineSubtotal(l.qty, l.unitPrice), 0)
}

export function discountAmount(subtotal: number, kind: 'amount' | 'percent', value: number): number {
  const raw = kind === 'percent' ? roundHalfUp((subtotal * value) / 100) : value
  if (raw < 0) return 0
  if (raw > subtotal) return subtotal
  return raw
}

// Pro-rata by line value, then hand each leftover قرش to the largest-value line so the
// parts sum to the whole exactly (largest-remainder).
export function distributeDiscount(lineTotals: number[], discount: number): number[] {
  const subtotal = lineTotals.reduce((a, b) => a + b, 0)
  if (discount <= 0 || subtotal <= 0) return lineTotals.map(() => 0)
  const exact = lineTotals.map((t) => (t * discount) / subtotal)
  const floors = exact.map((x) => Math.floor(x))
  let remainder = discount - floors.reduce((a, b) => a + b, 0)
  const order = lineTotals
    .map((t, i) => ({ i, t }))
    .sort((a, b) => b.t - a.t || a.i - b.i)
  const parts = floors.slice()
  for (let k = 0; k < remainder; k++) parts[order[k % order.length].i] += 1
  return parts
}

export function provisionalCost(qtyOnHandBefore: number): boolean {
  return qtyOnHandBefore <= 0
}
