import { create } from 'zustand'
import type { NavKey } from '../app/nav'
import type { RouterInputs } from '../lib/trpc'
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

type ReportName = RouterInputs['reports']['exportCsv']['report']
type ReportPeriod = RouterInputs['reports']['exportCsv']['period']

export interface ReportsSlice {
  activeReport: ReportName
  period: ReportPeriod
  setActiveReport: (r: ReportName) => void
  setPeriod: (p: ReportPeriod) => void
}

export const useAppStore = create<AppState & ReportsSlice>((set) => ({
  lockState: 'unlocked',
  route: 'sale',
  drawerBalance: 0,
  readOnly: false,
  setRoute: (route) => set({ route }),
  lock: () => set({ lockState: 'locked' }),
  unlock: () => set({ lockState: 'unlocked' }),
  setDrawerBalance: (drawerBalance) => set({ drawerBalance }),
  setReadOnly: (readOnly) => set({ readOnly }),
  activeReport: 'daySummary',
  period: { kind: 'month', month: new Date().toISOString().slice(0, 7) },
  setActiveReport: (r) => set({ activeReport: r }),
  setPeriod: (p) => set({ period: p }),
}))
