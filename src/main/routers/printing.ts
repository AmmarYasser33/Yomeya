import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { router, publicProcedure, protectedProcedure } from '../trpc/trpc'
import { appError } from '../trpc/errors'
import { settings, invoices, invoiceLines, items, variants } from '../db/schema'
import { printReceipt, getPrinters as listVia, type PrintDeps, type PrinterConfig } from '../services/printing/print'
import { parsePrinterConfig } from '../services/printing/config'
import type { ReceiptData } from '../services/printing/render'
import type { Ctx } from '../trpc/context'
import { applyWindowGuards } from '../window'

type InvoiceLine = typeof invoiceLines.$inferSelect

function readShop(db: Ctx['db']): { name: string; phone?: string; address?: string } {
  const row = db.select().from(settings).where(eq(settings.key, 'shop')).get()
  const v = row?.value ? JSON.parse(row.value) : {}
  return { name: v.name ?? '', phone: v.phone, address: v.address }
}

function readPrinterCfg(db: Ctx['db']): PrinterConfig {
  const row = db.select().from(settings).where(eq(settings.key, 'printer')).get()
  return parsePrinterConfig(row?.value ?? null)
}

// `saveSale` stores itemId/variantId and STRIPS the display `description` for catalog lines, so a
// naive `description ?? '#'+itemId` prints "#3" — fall back through the catalog (variant → its parent
// item + size/color → item name) before the free note.
function resolveLineName(db: Ctx['db'], l: InvoiceLine): string {
  if (l.variantId) {
    const v = db.select().from(variants).where(eq(variants.id, l.variantId)).get()
    const it = v ? db.select().from(items).where(eq(items.id, v.itemId)).get() : null
    const bits = [it?.name, v?.size, v?.color].filter(Boolean)
    if (bits.length) return bits.join(' ')
  }
  if (l.itemId) {
    const it = db.select().from(items).where(eq(items.id, l.itemId)).get()
    if (it?.name) return it.name
  }
  return l.description ?? `#${l.itemId ?? l.variantId ?? ''}`
}

function invoiceToReceipt(db: Ctx['db'], invoiceId: number): ReceiptData {
  const inv = db.select().from(invoices).where(eq(invoices.id, invoiceId)).get()
  if (!inv) throw appError('NOT_FOUND', 'printing.invoiceNotFound')
  const lines = db.select().from(invoiceLines).where(eq(invoiceLines.invoiceId, invoiceId)).all()
  const shop = readShop(db)
  const change = inv.paidCash - inv.total
  const prefix = inv.kind === 'return' ? 'RET' : 'INV'
  return {
    shopName: shop.name, shopPhone: shop.phone, shopAddress: shop.address,
    invoiceNo: `${prefix}-${String(inv.no).padStart(6, '0')}`,
    createdAt: inv.createdAt,
    lines: lines.map((l) => ({ name: resolveLineName(db, l), qty: l.qty, unitPrice: l.unitPrice, total: l.total })),
    subtotal: inv.subtotal, discount: inv.discountValue ?? 0, total: inv.total,
    paidCash: inv.paidCash, change: change > 0 ? change : 0,
  }
}

const TEST_RECEIPT: ReceiptData = {
  shopName: 'يومية', invoiceNo: 'TEST-000000', createdAt: 0,
  lines: [{ name: 'صفحة فحص', qty: 1, unitPrice: 12345, total: 12345 }],
  subtotal: 12345, discount: 0, total: 12345, paidCash: 12345, change: 0,
  footer: 'الطابعة جاهزة',
}

export function makePrintingRouter(deps: PrintDeps) {
  return router({
    // PUBLIC: selling is public (sell-anytime), so a cashier in sales-only mode must be able to
    // print/reprint a receipt without unlocking the books. It only reads an existing invoice +
    // shop name + printer config — the same receipt the customer already holds; no books data leaks.
    printReceipt: publicProcedure.input(z.object({ invoiceId: z.number().int().positive() }))
      .mutation(async ({ ctx, input }) => {
        const data = invoiceToReceipt(ctx.db, input.invoiceId)
        return { result: await printReceipt(data, readPrinterCfg(ctx.db), deps) }
      }),
    // testPage/getPrinters stay protected — they live only in the (books-gated) Settings screen.
    testPage: protectedProcedure.mutation(async ({ ctx }) => {
      const shop = readShop(ctx.db)
      const data = { ...TEST_RECEIPT, shopName: shop.name || TEST_RECEIPT.shopName }
      return { result: await printReceipt(data, readPrinterCfg(ctx.db), deps) }
    }),
    getPrinters: protectedProcedure.query(async () => ({ printers: await listVia(deps) })),
  })
}

export function buildPrintDeps(): PrintDeps {
  return {
    async posPrint(html, opts) {
      const { PosPrinter } = await import('electron-pos-printer')
      // Security exception: electron-pos-printer spawns its own bundled BrowserWindow with
      // nodeIntegration:true / contextIsolation:false (we cannot override its webPreferences). It renders
      // ONLY Main-generated local receipt HTML — never remote or user-authored content — and prints
      // silently. Accepted under the v1 threat model (a cooperative single owner on one offline machine);
      // the app's own windows keep the strict sandbox/contextIsolation/CSP guarantees.
      await PosPrinter.print(
        [{ type: 'text', value: html }],
        { printerName: opts.printerName, width: `${opts.widthMm}mm`, silent: true, preview: false } as any,
      )
    },
    async rasterPrint(html, opts) {
      const { BrowserWindow } = await import('electron')
      const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true, sandbox: true, contextIsolation: true } })
      applyWindowGuards(win)
      try {
        await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html))
        const png = await win.webContents.capturePage()
        const { printer: ThermalPrinter, types } = await import('node-thermal-printer')
        const p = new ThermalPrinter({
          type: types.EPSON,
          interface: opts.netAddress ? `tcp://${opts.netAddress}` : `printer:${opts.printerName ?? ''}`,
        })
        await p.printImageBuffer(png.toPNG())
        if (opts.drawerKick) p.raw(Buffer.from(opts.drawerKick))
        p.cut()
        await p.execute()
      } finally {
        win.destroy()
      }
    },
    async listPrinters() {
      const { BrowserWindow } = await import('electron')
      const existing = BrowserWindow.getAllWindows()[0]
      const temp = existing ?? new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true } })
      if (!existing) applyWindowGuards(temp)
      try {
        const list = await temp.webContents.getPrintersAsync()
        return list.map((p) => p.name)
      } finally {
        if (!existing) temp.destroy()
      }
    },
  }
}

export const printingRouter = makePrintingRouter(buildPrintDeps())
