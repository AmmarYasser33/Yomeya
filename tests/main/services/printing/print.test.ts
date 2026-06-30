// tests/main/services/printing/print.test.ts
import { it, expect, vi } from 'vitest'
import { printReceipt, getPrinters, type PrinterConfig, type PrintDeps } from '../../../../src/main/services/printing/print'
import type { ReceiptData } from '../../../../src/main/services/printing/render'

const data: ReceiptData = {
  shopName: 'محل', invoiceNo: 'INV-000001', createdAt: 0,
  lines: [{ name: 'صنف', qty: 1, unitPrice: 1000, total: 1000 }],
  subtotal: 1000, discount: 0, total: 1000, paidCash: 1000, change: 0,
}
const cfg: PrinterConfig = { widthMm: 80, drawerKick: false }

function deps(over: Partial<PrintDeps> = {}): PrintDeps {
  return {
    posPrint: vi.fn().mockResolvedValue(undefined),
    rasterPrint: vi.fn().mockResolvedValue(undefined),
    listPrinters: vi.fn().mockResolvedValue(['Xprinter 80mm', 'PDF']),
    ...over,
  }
}

it('prints via the primary path when it succeeds', async () => {
  const d = deps()
  const r = await printReceipt(data, cfg, d)
  expect(r).toEqual({ ok: true, via: 'primary' })
  expect(d.posPrint).toHaveBeenCalledOnce()
  expect(d.rasterPrint).not.toHaveBeenCalled()
})

it('falls back to raster when the primary path throws', async () => {
  const d = deps({ posPrint: vi.fn().mockRejectedValue(new Error('no printer')) })
  const r = await printReceipt(data, cfg, d)
  expect(r).toEqual({ ok: true, via: 'fallback' })
  expect(d.rasterPrint).toHaveBeenCalledOnce()
})

it('returns ok:false without throwing when both paths fail', async () => {
  const d = deps({
    posPrint: vi.fn().mockRejectedValue(new Error('a')),
    rasterPrint: vi.fn().mockRejectedValue(new Error('b')),
  })
  const r = await printReceipt(data, cfg, d)
  expect(r).toEqual({ ok: false, via: 'none' })
})

it('passes the drawer-kick bytes to the fallback when drawerKick is enabled', async () => {
  const raster = vi.fn().mockResolvedValue(undefined)
  const d = deps({ posPrint: vi.fn().mockRejectedValue(new Error('x')), rasterPrint: raster })
  await printReceipt(data, { ...cfg, drawerKick: true }, d)
  expect(raster.mock.calls[0][1].drawerKick).toBeInstanceOf(Uint8Array)
})

it('lists printers through the injected dependency', async () => {
  expect(await getPrinters(deps())).toEqual(['Xprinter 80mm', 'PDF'])
})
