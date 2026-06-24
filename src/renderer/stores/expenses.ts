import { create } from 'zustand'

export type ExpenseCategory = 'rent' | 'electricity' | 'wages' | 'transport' | 'other'

type ExpensesState = {
  category: ExpenseCategory
  setCategory: (c: ExpenseCategory) => void
}

export const useExpensesStore = create<ExpensesState>((set) => ({
  category: 'other',
  setCategory: (category) => set({ category }),
}))
