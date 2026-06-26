import { create } from 'zustand'

export interface SaleLine { itemId?: number; variantId?: number; description?: string; qty: number; unitPrice: number; costAvg?: number }
interface SaleState {
  lines: SaleLine[]; activeIndex: number
  discountKind?: 'amount' | 'percent'; discountValue: number
  addLine: (l: SaleLine) => void
  adjustQty: (index: number, delta: number) => void
  bumpQty: (delta: number) => void
  setActive: (i: number) => void
  setDiscount: (kind: 'amount' | 'percent' | undefined, value: number) => void
  clear: () => void
}
export const useSaleStore = create<SaleState>((set, get) => ({
  lines: [], activeIndex: -1, discountValue: 0,
  addLine: (l) => set((s) => ({ lines: [...s.lines, l], activeIndex: s.lines.length })),
  adjustQty: (index, delta) => set((s) => {
    if (index < 0 || index >= s.lines.length) return s
    const lines = s.lines.slice()
    const q = lines[index].qty + delta
    if (q <= 0) { lines.splice(index, 1); return { lines, activeIndex: Math.min(s.activeIndex, lines.length - 1) } }
    lines[index] = { ...lines[index], qty: q }
    return { lines }
  }),
  bumpQty: (delta) => get().adjustQty(get().activeIndex, delta),
  setActive: (i) => set({ activeIndex: i }),
  setDiscount: (kind, value) => set({ discountKind: kind, discountValue: value }),
  clear: () => set({ lines: [], activeIndex: -1, discountKind: undefined, discountValue: 0 }),
}))
