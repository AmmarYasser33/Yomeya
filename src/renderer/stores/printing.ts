import { create } from 'zustand'

type PrinterSettings = { widthMm: 80 | 58; drawerKick: boolean; printerName?: string }
type PrintingState = {
  settings: PrinterSettings
  setWidth: (w: 80 | 58) => void
  setDrawerKick: (v: boolean) => void
  setPrinter: (name: string) => void
  setAll: (cfg: PrinterSettings) => void
}

export const usePrintingStore = create<PrintingState>((set) => ({
  settings: { widthMm: 80, drawerKick: false },
  setWidth: (widthMm) => set((s) => ({ settings: { ...s.settings, widthMm } })),
  setDrawerKick: (drawerKick) => set((s) => ({ settings: { ...s.settings, drawerKick } })),
  setPrinter: (printerName) => set((s) => ({ settings: { ...s.settings, printerName } })),
  setAll: (settings) => set({ settings }),
}))
