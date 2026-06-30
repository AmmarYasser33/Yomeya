import { it, expect, beforeEach, vi } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { makePrintingRouter } from '../../../src/main/routers/printing'
import { router } from '../../../src/main/trpc/router'
import { settings, invoices, invoiceLines } from '../../../src/main/db/schema'
import type { PrintDeps } from '../../../src/main/services/printing/print'

let db: ReturnType<typeof openDb>
beforeEach(() => {
  db = openDb(':memory:'); runMigrations(db); seed(db)
  db.insert(settings).values({ key: 'shop', value: JSON.stringify({ name: 'محل الحاج سامي', phone: '0100' }) })
    .onConflictDoUpdate({ target: settings.key, set: { value: JSON.stringify({ name: 'محل الحاج سامي', phone: '0100' }) } }).run()
  db.insert(settings).values({ key: 'printer', value: JSON.stringify({ widthMm: 80, drawerKick: false }) })
    .onConflictDoUpdate({ target: settings.key, set: { value: JSON.stringify({ widthMm: 80, drawerKick: false }) } }).run()
  db.insert(invoices).values({ branchId: 1, no: 123, kind: 'sale', subtotal: 21500, total: 21500, paidCash: 21500, onCredit: 0, createdAt: 0 }).run()
  db.insert(invoiceLines).values({ invoiceId: 1, description: 'شاي', qty: 2, unitPrice: 4000, unitCost: 0, total: 8000 }).run()
})

function deps(over: Partial<PrintDeps> = {}): PrintDeps {
  return {
    posPrint: vi.fn().mockResolvedValue(undefined),
    rasterPrint: vi.fn().mockResolvedValue(undefined),
    listPrinters: vi.fn().mockResolvedValue(['Xprinter 80mm']),
    ...over,
  }
}
const caller = (d: PrintDeps) => router({ printing: makePrintingRouter(d) }).createCaller({ db, token: null })

it('prints an existing invoice via the primary path', async () => {
  const d = deps()
  const out = await caller(d).printing.printReceipt({ invoiceId: 1 })
  expect(out.result).toEqual({ ok: true, via: 'primary' })
  expect((d.posPrint as any).mock.calls[0][0]).toContain('INV-000123') // formatted invoice no
})

it('reports a non-blocking failure (ok:false) instead of throwing when both paths fail', async () => {
  const d = deps({ posPrint: vi.fn().mockRejectedValue(new Error('a')), rasterPrint: vi.fn().mockRejectedValue(new Error('b')) })
  const out = await caller(d).printing.printReceipt({ invoiceId: 1 })
  expect(out.result.ok).toBe(false)
})

it('throws NOT_FOUND for a missing invoice', async () => {
  await expect(caller(deps()).printing.printReceipt({ invoiceId: 999 })).rejects.toThrow()
})

it('prints a test page and lists printers', async () => {
  const d = deps()
  expect((await caller(d).printing.testPage()).result.ok).toBe(true)
  expect((await caller(d).printing.getPrinters()).printers).toEqual(['Xprinter 80mm'])
})
