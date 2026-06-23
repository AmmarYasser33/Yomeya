import { create } from 'zustand'
import type { NavKey } from '../app/nav'
export { useSaleStore } from './sale'
export { useInventoryStore } from './inventory'
export { useCashStore } from './cash'

export type LockState = 'locked' | 'unlocked'

interface AppState {
  lockState: LockState
  route: NavKey
  drawerBalance: number
  setRoute: (route: NavKey) => void
  lock: () => void
  unlock: () => void
  setDrawerBalance: (balance: number) => void
}

export const useAppStore = create<AppState>((set) => ({
  lockState: 'unlocked',
  route: 'sale',
  drawerBalance: 0,
  setRoute: (route) => set({ route }),
  lock: () => set({ lockState: 'locked' }),
  unlock: () => set({ lockState: 'unlocked' }),
  setDrawerBalance: (drawerBalance) => set({ drawerBalance }),
}))
