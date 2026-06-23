// src/main/routers/inventory.ts
import { z } from 'zod'
import { eq, like } from 'drizzle-orm'
import { router, protectedProcedure } from '../trpc/trpc'
import { appError } from '../trpc/errors'
import { items, variants } from '../db/schema'
import { normalizeArabic } from '../lib/arabic-normalize'

export interface ItemRow {
  id: number; name: string; type: 'simple' | 'model'; unit: string
  price: number; costAvg: number; qty: number; reorderLevel: number; isActive: boolean; lowStock: boolean
}
export interface Variant {
  id: number; itemId: number; size: string | null; color: string | null; barcode: string | null
  price: number; costAvg: number; qty: number; reorderLevel: number | null; lowStock: boolean
}
export interface ItemDetail extends ItemRow {
  searchName: string; bulkUnit: string | null; bulkFactor: number | null; barcode: string | null; variants: Variant[]
}
export interface ItemInput {
  name: string; unit: string; price: number; costAvg?: number; qty?: number
  reorderLevel?: number; barcode?: string; bulkUnit?: string; bulkFactor?: number
}
export interface ItemPatch { id: number; name?: string; price?: number; reorderLevel?: number; barcode?: string; isActive?: boolean }
export interface ModelWizard {
  name: string; unit: string; price: number; sizes: string[]; colors: string[]; reorderLevel?: number
  overrides?: { size: string; color: string; priceOverride?: number; barcode?: string }[]
}
export interface AdjustInput { itemId?: number; variantId?: number; qtyDelta: number; reason: 'damage' | 'count' | 'other'; note?: string }

function toVariant(v: any, parentPrice: number): Variant {
  const price = v.priceOverride ?? parentPrice
  const low = v.reorderLevel != null && v.qty <= v.reorderLevel
  return { id: v.id, itemId: v.itemId, size: v.size, color: v.color, barcode: v.barcode, price, costAvg: v.costAvg, qty: v.qty, reorderLevel: v.reorderLevel, lowStock: low }
}

export const inventoryRouter = router({
  listItems: protectedProcedure.input(z.object({ filter: z.string().optional() }))
    .query(({ ctx, input }): ItemRow[] => {
      const rows = input.filter && input.filter.trim()
        ? ctx.db.select().from(items).where(like(items.searchName, `%${normalizeArabic(input.filter)}%`)).all()
        : ctx.db.select().from(items).all()
      return rows.map((it: any) => ({
        id: it.id, name: it.name, type: it.type, unit: it.unit, price: it.price, costAvg: it.costAvg,
        qty: it.qty, reorderLevel: it.reorderLevel, isActive: !!it.isActive,
        lowStock: it.type === 'simple' && it.qty <= it.reorderLevel,
      }))
    }),

  listVariants: protectedProcedure.input(z.object({ itemId: z.number().int().positive() }))
    .query(({ ctx, input }): Variant[] => {
      const parent = ctx.db.select().from(items).where(eq(items.id, input.itemId)).get()
      if (!parent) throw appError('NOT_FOUND', 'inventory.itemMissing')
      return ctx.db.select().from(variants).where(eq(variants.itemId, input.itemId)).all().map((v: any) => toVariant(v, parent.price))
    }),

  getItem: protectedProcedure.input(z.object({ id: z.number().int().positive() }))
    .query(({ ctx, input }): ItemDetail => {
      const it = ctx.db.select().from(items).where(eq(items.id, input.id)).get()
      if (!it) throw appError('NOT_FOUND', 'inventory.itemMissing')
      const vs = ctx.db.select().from(variants).where(eq(variants.itemId, it.id)).all().map((v: any) => toVariant(v, it.price))
      return {
        id: it.id, name: it.name, type: it.type, unit: it.unit, price: it.price, costAvg: it.costAvg,
        qty: it.qty, reorderLevel: it.reorderLevel, isActive: !!it.isActive,
        lowStock: it.type === 'simple' && it.qty <= it.reorderLevel,
        searchName: it.searchName, bulkUnit: it.bulkUnit, bulkFactor: it.bulkFactor, barcode: it.barcode, variants: vs,
      }
    }),
})
