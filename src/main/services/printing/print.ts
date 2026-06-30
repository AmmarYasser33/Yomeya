// src/main/services/printing/print.ts
import { renderReceiptHtml, DRAWER_KICK, type ReceiptData } from './render'

export type PrinterConfig = { printerName?: string; widthMm: 80 | 58; drawerKick: boolean; netAddress?: string }
export type PrintResult = { ok: boolean; via: 'primary' | 'fallback' | 'none' }
export type PrintDeps = {
  posPrint: (html: string, opts: { printerName?: string; widthMm: number }) => Promise<void>
  rasterPrint: (html: string, opts: { netAddress?: string; printerName?: string; drawerKick?: Uint8Array }) => Promise<void>
  listPrinters: () => Promise<string[]>
}

export async function printReceipt(data: ReceiptData, cfg: PrinterConfig, deps: PrintDeps): Promise<PrintResult> {
  const html = renderReceiptHtml(data, cfg.widthMm)
  try {
    await deps.posPrint(html, { printerName: cfg.printerName, widthMm: cfg.widthMm })
    return { ok: true, via: 'primary' }
  } catch {
    try {
      await deps.rasterPrint(html, {
        netAddress: cfg.netAddress,
        printerName: cfg.printerName,
        drawerKick: cfg.drawerKick ? DRAWER_KICK : undefined,
      })
      return { ok: true, via: 'fallback' }
    } catch {
      return { ok: false, via: 'none' }
    }
  }
}

export async function getPrinters(deps: Pick<PrintDeps, 'listPrinters'>): Promise<string[]> {
  return deps.listPrinters()
}
