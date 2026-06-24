import { create } from 'zustand'

export type DraftPurchaseLine = { key: string; itemId: number | null; name: string; qty: number; lineTotal: number }

type SuppliersState = {
  lines: DraftPurchaseLine[]
  addLine: (l: DraftPurchaseLine) => void
  removeLine: (key: string) => void
  reset: () => void
}

export const useSuppliersStore = create<SuppliersState>((set) => ({
  lines: [],
  addLine: (l) => set((s) => ({ lines: [...s.lines, l] })),
  removeLine: (key) => set((s) => ({ lines: s.lines.filter((x) => x.key !== key) })),
  reset: () => set({ lines: [] }),
}))
