import { create } from 'zustand'

type UpdaterUiState = { lastChecked: number | null; markChecked: () => void }
export const useUpdaterStore = create<UpdaterUiState>((set) => ({
  lastChecked: null,
  markChecked: () => set({ lastChecked: Date.now() }),
}))
