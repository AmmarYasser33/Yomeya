import type { PrinterConfig } from './print'

// Single source for parsing the persisted 'printer' setting. Unset/empty ⇒ the 80mm no-kick default,
// identical whether read from the Settings screen or the print path.
export function parsePrinterConfig(raw: string | null): PrinterConfig {
  if (raw === null || raw === '') return { widthMm: 80, drawerKick: false }
  const v = JSON.parse(raw) as Partial<PrinterConfig>
  return { printerName: v.printerName, widthMm: v.widthMm === 58 ? 58 : 80, drawerKick: !!v.drawerKick, netAddress: v.netAddress }
}
