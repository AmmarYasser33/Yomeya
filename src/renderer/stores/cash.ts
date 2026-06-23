import { create } from 'zustand'

interface CashState {
  drawerBalance: number
  setDrawerBalance: (p: number) => void
}

export const useCashStore = create<CashState>((set) => ({
  drawerBalance: 0,
  setDrawerBalance: (p) => set({ drawerBalance: p }),
}))
