import { create } from 'zustand'

type OnboardingState = { helpOpen: boolean; openHelp: () => void; closeHelp: () => void }
export const useOnboardingStore = create<OnboardingState>((set) => ({
  helpOpen: false,
  openHelp: () => set({ helpOpen: true }),
  closeHelp: () => set({ helpOpen: false }),
}))
