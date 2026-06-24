import { create } from 'zustand'

type CustomersState = {
  selectedId: number | null
  pickerOpen: boolean
  select: (id: number) => void
  openPicker: () => void
  closePicker: () => void
}

export const useCustomersStore = create<CustomersState>((set) => ({
  selectedId: null,
  pickerOpen: false,
  select: (id) => set({ selectedId: id }),
  openPicker: () => set({ pickerOpen: true }),
  closePicker: () => set({ pickerOpen: false }),
}))
