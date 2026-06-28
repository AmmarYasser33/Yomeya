import { create } from 'zustand'

// A line targets either a simple item (itemId) or a model variant (variantId) — never both. The grid
// sets the right one from the search hit's kind so a variant purchase updates the variant, not its parent.
export type DraftPurchaseLine = { key: string; itemId: number | null; variantId: number | null; name: string; qty: number; lineTotal: number }

export type PurchaseLinePayload = { itemId?: number; variantId?: number; qty: number; lineTotal: number }

// Map a draft line to savePurchase's exactly-one-target line shape (variant wins; never sends both).
export function toPurchaseLine(l: DraftPurchaseLine): PurchaseLinePayload {
  return l.variantId != null
    ? { variantId: l.variantId, qty: l.qty, lineTotal: l.lineTotal }
    : { itemId: l.itemId ?? undefined, qty: l.qty, lineTotal: l.lineTotal }
}

type SuppliersState = {
  selectedId: number | null
  select: (id: number) => void
  clearSelection: () => void
  lines: DraftPurchaseLine[]
  addLine: (l: DraftPurchaseLine) => void
  removeLine: (key: string) => void
  reset: () => void
}

export const useSuppliersStore = create<SuppliersState>((set) => ({
  selectedId: null,
  select: (id) => set({ selectedId: id }),
  clearSelection: () => set({ selectedId: null }),
  lines: [],
  addLine: (l) => set((s) => ({ lines: [...s.lines, l] })),
  removeLine: (key) => set((s) => ({ lines: s.lines.filter((x) => x.key !== key) })),
  reset: () => set({ lines: [] }),
}))
