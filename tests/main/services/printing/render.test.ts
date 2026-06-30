// tests/main/services/printing/render.test.ts
import { it, expect } from 'vitest'
import { renderReceiptHtml, DRAWER_KICK, type ReceiptData } from '../../../../src/main/services/printing/render'

const data: ReceiptData = {
  shopName: 'محل الحاج سامي',
  shopPhone: '0100 123 4567',
  invoiceNo: 'INV-000123',
  createdAt: Date.UTC(2026, 5, 21, 12, 0),
  lines: [
    { name: 'شاي العروسة', qty: 2, unitPrice: 4000, total: 8000 },
    { name: 'رز الضحى', qty: 1, unitPrice: 13500, total: 13500 },
  ],
  subtotal: 21500,
  discount: 0,
  total: 21500,
  paidCash: 25000,
  change: 3500,
  footer: 'شكرًا لزيارتكم',
}

it('renders an RTL receipt with shop name, invoice no, lines and money formatted from قرش', () => {
  const html = renderReceiptHtml(data, 80)
  expect(html).toContain('dir="rtl"')
  expect(html).toContain('محل الحاج سامي')
  expect(html).toContain('INV-000123')
  expect(html).toContain('شاي العروسة')
  expect(html).toContain('215.00') // 21500 قرش subtotal
  expect(html).toContain('35.00')  // 3500 قرش change
  expect(html).toContain('شكرًا لزيارتكم')
})

it('sets the page width to the requested mm and 58mm is narrower than 80mm', () => {
  expect(renderReceiptHtml(data, 80)).toContain('80mm')
  expect(renderReceiptHtml(data, 58)).toContain('58mm')
})

it('omits the discount row when discount is zero and shows it when positive', () => {
  expect(renderReceiptHtml(data, 80)).not.toContain('الخصم')
  expect(renderReceiptHtml({ ...data, discount: 500 }, 80)).toContain('الخصم')
})

it('exposes the ESC p drawer-kick pulse', () => {
  expect(Array.from(DRAWER_KICK)).toEqual([0x1b, 0x70, 0x00, 0x19, 0xfa])
})
