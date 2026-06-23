import { create } from 'zustand'

export interface SaleLine { itemId?: number; variantId?: number; description?: string; qty: number; unitPrice: number; costAvg?: number }
interface SaleState {
  lines: SaleLine[]; activeIndex: number
  discountKind?: 'amount' | 'percent'; discountValue: number
  addLine: (l: SaleLine) => void
  bumpQty: (delta: number) => void
  setActive: (i: number) => void
  setDiscount: (kind: 'amount' | 'percent' | undefined, value: number) => void
  clear: () => void
}
export const useSaleStore = create<SaleState>((set) => ({
  lines: [], activeIndex: -1, discountValue: 0,
  addLine: (l) => set((s) => ({ lines: [...s.lines, l], activeIndex: s.lines.length })),
  bumpQty: (delta) => set((s) => {
    if (s.activeIndex < 0) return s
    const lines = s.lines.slice()
    const q = lines[s.activeIndex].qty + delta
    if (q <= 0) { lines.splice(s.activeIndex, 1); return { lines, activeIndex: Math.min(s.activeIndex, lines.length - 1) } }
    lines[s.activeIndex] = { ...lines[s.activeIndex], qty: q }
    return { lines }
  }),
  setActive: (i) => set({ activeIndex: i }),
  setDiscount: (kind, value) => set({ discountKind: kind, discountValue: value }),
  clear: () => set({ lines: [], activeIndex: -1, discountKind: undefined, discountValue: 0 }),
}))
