import { create } from 'zustand'

type View = 'trial' | 'activate'
type LicenseUiState = { view: View; showActivate: () => void; showTrial: () => void }

export const useLicenseStore = create<LicenseUiState>((set) => ({
  view: 'trial',
  showActivate: () => set({ view: 'activate' }),
  showTrial: () => set({ view: 'trial' }),
}))
