import { create } from 'zustand'

interface InvState { filter: string; setFilter: (f: string) => void }
export const useInventoryStore = create<InvState>((set) => ({ filter: '', setFilter: (f) => set({ filter: f }) }))
