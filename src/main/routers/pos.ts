// src/main/routers/pos.ts
import { z } from 'zod'
import { sql, eq, and } from 'drizzle-orm'
import { router, publicProcedure } from '../trpc/trpc'
import { items, variants, settings } from '../db/schema'
import { normalizeArabic } from '../lib/arabic-normalize'

export interface SaleLineDraft { itemId?: number; variantId?: number; description?: string; qty: number; unitPrice: number }
export interface SaleDraft {
  branchId: number; customerId?: number; onCredit: number; paidCash: number
  discountKind?: 'amount' | 'percent'; discountValue?: number; lines: SaleLineDraft[]
}
export interface ReturnLineDraft { itemId?: number; variantId?: number; description?: string; qty: number }
export interface ReturnFreeLine { description: string; qty: number; unitPrice: number }
export interface ReturnDraft { branchId: number; refInvoiceId?: number; lines: ReturnLineDraft[]; freeLines?: ReturnFreeLine[] }
export interface InvoiceDetailLine {
  id: number; itemId: number | null; variantId: number | null; description: string | null
  qty: number; unitPrice: number; unitCost: number; total: number; name: string
}
export interface InvoiceDetail {
  id: number; no: number; kind: 'sale' | 'return'; refInvoiceId: number | null
  customerId: number | null; subtotal: number; discountKind: 'amount' | 'percent' | null
  discountValue: number | null; total: number; paidCash: number; onCredit: number
  createdAt: number; lines: InvoiceDetailLine[]
}
export interface ItemHit {
  kind: 'item' | 'variant'; itemId: number; variantId: number | null
  name: string; price: number; costAvg: number; qty: number; barcode: string | null
}

const saleLineSchema = z.object({
  itemId: z.number().int().positive().optional(),
  variantId: z.number().int().positive().optional(),
  description: z.string().min(1).optional(),
  qty: z.number().int().positive(),
  unitPrice: z.number().int().nonnegative(),
})
export const saleDraftSchema = z.object({
  branchId: z.number().int().positive(),
  customerId: z.number().int().positive().optional(),
  onCredit: z.number().int().nonnegative(),
  paidCash: z.number().int().nonnegative(),
  discountKind: z.enum(['amount', 'percent']).optional(),
  discountValue: z.number().int().nonnegative().optional(),
  lines: z.array(saleLineSchema).min(1),
})
  // Phase-1 cash-only pin. The credit fields EXIST in the type and the money leg is wired in
  // saveSale; Phase 2 edits ONLY these .refine() calls (removes the cash-only pin, adds the single
  // onCredit > 0 ⇒ customerId != null rule). Balance (paidCash + onCredit === total) is NOT a refine —
  // `total` is not a schema field; the body below computes it and throws pos.errors.unbalanced.
  .refine((d) => d.onCredit === 0, { message: 'pos.cashOnly', path: ['onCredit'] })
  .refine((d) => d.customerId == null, { message: 'pos.cashOnly', path: ['customerId'] })

function settingValue(db: any, key: string): string | null {
  const row = db.select().from(settings).where(eq(settings.key, key)).get()
  return row ? row.value : null
}

export const posRouter = router({
  searchItems: publicProcedure
    .input(z.object({ q: z.string() }))
    .query(({ ctx, input }): ItemHit[] => {
      const raw = input.q.trim()
      if (!raw) return []
      const norm = normalizeArabic(raw)
      const like = `%${norm}%`
      const itemRows = ctx.db
        .select()
        .from(items)
        .where(and(eq(items.isActive, 1), sql`(${items.searchName} LIKE ${like} OR ${items.barcode} = ${raw})`))
        .all()
      const hits: ItemHit[] = []
      for (const it of itemRows) {
        if (it.type === 'model') {
          const vs = ctx.db.select().from(variants).where(eq(variants.itemId, it.id)).all()
          for (const v of vs) {
            hits.push({
              kind: 'variant', itemId: it.id, variantId: v.id, name: it.name,
              price: v.priceOverride ?? it.price, costAvg: v.costAvg, qty: v.qty, barcode: v.barcode,
            })
          }
        } else {
          hits.push({
            kind: 'item', itemId: it.id, variantId: null, name: it.name,
            price: it.price, costAvg: it.costAvg, qty: it.qty, barcode: it.barcode,
          })
        }
      }
      // direct barcode match on a variant when the item name didn't match
      const vByCode = ctx.db.select().from(variants).where(eq(variants.barcode, raw)).all()
      for (const v of vByCode) {
        if (hits.some((h) => h.variantId === v.id)) continue
        const parent = ctx.db.select().from(items).where(eq(items.id, v.itemId)).get()
        if (parent) hits.push({
          kind: 'variant', itemId: parent.id, variantId: v.id, name: parent.name,
          price: v.priceOverride ?? parent.price, costAvg: v.costAvg, qty: v.qty, barcode: v.barcode,
        })
      }
      return hits
    }),

  getDraft: publicProcedure.query(({ ctx }): SaleDraft | null => {
    const v = settingValue(ctx.db, 'draft_invoice')
    return v ? (JSON.parse(v) as SaleDraft) : null
  }),

  setDraft: publicProcedure.input(saleDraftSchema).mutation(({ ctx, input }) => {
    ctx.db
      .insert(settings)
      .values({ key: 'draft_invoice', value: JSON.stringify(input) })
      .onConflictDoUpdate({ target: settings.key, set: { value: JSON.stringify(input) } })
      .run()
  }),

  clearDraft: publicProcedure.mutation(({ ctx }) => {
    ctx.db.delete(settings).where(eq(settings.key, 'draft_invoice')).run()
  }),
})
