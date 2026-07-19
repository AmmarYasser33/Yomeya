import { create } from 'zustand'

export interface SaleLine { itemId?: number; variantId?: number; description?: string; qty: number; unitPrice: number; costAvg?: number }

// Two lines are the "same product" only when they hit the same catalog target: the same variant, or
// the same simple item (a variant and its parent item are NOT the same). Description-only lines are
// ad-hoc quick-sales — each stays its own line so the cashier can price them independently.
function sameProduct(a: SaleLine, b: SaleLine): boolean {
  if (a.variantId != null || b.variantId != null) return a.variantId === b.variantId
  if (a.itemId != null || b.itemId != null) return a.itemId === b.itemId
  return false
}
interface SaleState {
  lines: SaleLine[]; activeIndex: number
  discountKind?: 'amount' | 'percent'; discountValue: number
  addLine: (l: SaleLine) => void
  adjustQty: (index: number, delta: number) => void
  bumpQty: (delta: number) => void
  setPrice: (index: number, unitPrice: number) => void
  setActive: (i: number) => void
  setDiscount: (kind: 'amount' | 'percent' | undefined, value: number) => void
  clear: () => void
}
export const useSaleStore = create<SaleState>((set, get) => ({
  lines: [], activeIndex: -1, discountValue: 0,
  addLine: (l) => set((s) => {
    // Same product already in the cart → bump its quantity (and make it the active row) instead of
    // adding a duplicate line. Works for any entry point (quick grid, search, barcode) since they all
    // funnel through addLine carrying the catalog target.
    const i = s.lines.findIndex((x) => sameProduct(x, l))
    if (i >= 0) {
      const lines = s.lines.slice()
      lines[i] = { ...lines[i], qty: lines[i].qty + l.qty }
      return { lines, activeIndex: i }
    }
    return { lines: [...s.lines, l], activeIndex: s.lines.length }
  }),
  adjustQty: (index, delta) => set((s) => {
    if (index < 0 || index >= s.lines.length) return s
    const lines = s.lines.slice()
    const q = lines[index].qty + delta
    if (q <= 0) { lines.splice(index, 1); return { lines, activeIndex: Math.min(s.activeIndex, lines.length - 1) } }
    lines[index] = { ...lines[index], qty: q }
    return { lines }
  }),
  bumpQty: (delta) => get().adjustQty(get().activeIndex, delta),
  setPrice: (index, unitPrice) => set((s) => {
    if (index < 0 || index >= s.lines.length) return s
    if (!Number.isInteger(unitPrice) || unitPrice < 0) return s // integer قرش only, never negative
    const lines = s.lines.slice()
    lines[index] = { ...lines[index], unitPrice }
    return { lines }
  }),
  setActive: (i) => set({ activeIndex: i }),
  setDiscount: (kind, value) => set({ discountKind: kind, discountValue: value }),
  clear: () => set({ lines: [], activeIndex: -1, discountKind: undefined, discountValue: 0 }),
}))
