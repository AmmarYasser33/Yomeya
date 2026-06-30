// src/main/services/printing/render.ts
import { formatMoney } from '../../lib/money'
import { formatDateTime } from '../../lib/time'

export type ReceiptLine = { name: string; qty: number; unitPrice: number; total: number }
export type ReceiptData = {
  shopName: string
  shopPhone?: string
  shopAddress?: string
  invoiceNo: string
  createdAt: number
  lines: ReceiptLine[]
  subtotal: number
  discount: number
  total: number
  paidCash: number
  change: number
  footer?: string
}

// Receipt labels are print-document text (not interactive UI — this is a Main-side ESC/POS document,
// Arabic-only in v1). They live in ONE typed constant instead of scattered literals; renderReceiptHtml
// takes them as a param (default = this), so the printing router can feed i18n-sourced strings from the
// `printing.*` namespace later without touching the pure renderer.
export type ReceiptLabels = { discount: string; subtotal: string; total: string; paid: string; change: string }
export const RECEIPT_LABELS_AR: ReceiptLabels = {
  discount: 'الخصم', subtotal: 'المجموع', total: 'الإجمالي', paid: 'المدفوع', change: 'الباقي',
}

// ESC p m t1 t2 — standard cash-drawer pulse on pin 2
export const DRAWER_KICK = new Uint8Array([0x1b, 0x70, 0x00, 0x19, 0xfa])

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function lineRow(l: ReceiptLine): string {
  return `<tr><td class="n">${esc(l.name)}</td><td class="q">${l.qty}</td><td class="p">${formatMoney(l.unitPrice, { currency: false })}</td><td class="t">${formatMoney(l.total, { currency: false })}</td></tr>`
}

export function renderReceiptHtml(data: ReceiptData, widthMm: 80 | 58, labels: ReceiptLabels = RECEIPT_LABELS_AR): string {
  const discountRow = data.discount > 0
    ? `<div class="row"><span>${labels.discount}</span><span class="num">${formatMoney(data.discount)}</span></div>`
    : ''
  const footer = data.footer ? `<div class="footer">${esc(data.footer)}</div>` : ''
  const phone = data.shopPhone ? `<div class="sub">${esc(data.shopPhone)}</div>` : ''
  const address = data.shopAddress ? `<div class="sub">${esc(data.shopAddress)}</div>` : ''
  const fontPx = widthMm === 58 ? 11 : 13
  return `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8">
<style>
@page { size: ${widthMm}mm auto; margin: 0; }
* { box-sizing: border-box; }
body { width: ${widthMm}mm; margin: 0; padding: 4mm 3mm; font-family: "Cairo", system-ui, sans-serif; font-size: ${fontPx}px; color: #000; }
.shop { text-align: center; font-weight: 700; font-size: ${fontPx + 4}px; }
.sub { text-align: center; }
.meta { display: flex; justify-content: space-between; margin: 6px 0; border-top: 1px dashed #000; border-bottom: 1px dashed #000; padding: 4px 0; }
table { width: 100%; border-collapse: collapse; }
td { padding: 2px 0; vertical-align: top; }
td.q, td.p, td.t { text-align: left; font-family: "IBM Plex Sans Arabic", monospace; direction: ltr; }
.row { display: flex; justify-content: space-between; margin-top: 4px; }
.num { font-family: "IBM Plex Sans Arabic", monospace; direction: ltr; unicode-bidi: isolate; }
.total { font-weight: 800; font-size: ${fontPx + 6}px; border-top: 1px solid #000; padding-top: 4px; margin-top: 6px; }
.footer { text-align: center; margin-top: 8px; }
</style></head><body>
<div class="shop">${esc(data.shopName)}</div>${phone}${address}
<div class="meta"><span>${esc(data.invoiceNo)}</span><span class="num">${formatDateTime(data.createdAt)}</span></div>
<table><tbody>${data.lines.map(lineRow).join('')}</tbody></table>
<div class="row"><span>${labels.subtotal}</span><span class="num">${formatMoney(data.subtotal)}</span></div>${discountRow}
<div class="row total"><span>${labels.total}</span><span class="num">${formatMoney(data.total)}</span></div>
<div class="row"><span>${labels.paid}</span><span class="num">${formatMoney(data.paidCash)}</span></div>
<div class="row"><span>${labels.change}</span><span class="num">${formatMoney(data.change)}</span></div>${footer}
</body></html>`
}
