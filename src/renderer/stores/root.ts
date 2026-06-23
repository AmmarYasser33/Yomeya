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
  readOnly: boolean
  setRoute: (route: NavKey) => void
  lock: () => void
  unlock: () => void
  setDrawerBalance: (balance: number) => void
  setReadOnly: (readOnly: boolean) => void
}

export const useAppStore = create<AppState>((set) => ({
  lockState: 'unlocked',
  route: 'sale',
  drawerBalance: 0,
  readOnly: false,
  setRoute: (route) => set({ route }),
  lock: () => set({ lockState: 'locked' }),
  unlock: () => set({ lockState: 'unlocked' }),
  setDrawerBalance: (drawerBalance) => set({ drawerBalance }),
  setReadOnly: (readOnly) => set({ readOnly }),
}))
