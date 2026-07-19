// src/main/routers/inventory.ts
import { z } from 'zod'
import { eq, like } from 'drizzle-orm'
import { router, protectedProcedure } from '../trpc/trpc'
import { appError } from '../trpc/errors'
import { items, variants, stockAdjustments } from '../db/schema'
import { normalizeArabic } from '../lib/arabic-normalize'
import { valueDelta } from '../lib/cost'
import { now } from '../lib/time'

export interface ItemRow {
  id: number; name: string; type: 'simple' | 'model'; unit: string; barcode: string | null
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
        id: it.id, name: it.name, type: it.type, unit: it.unit, barcode: it.barcode, price: it.price, costAvg: it.costAvg,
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

  createItem: protectedProcedure.input(z.object({
    name: z.string().min(1), unit: z.string().min(1), price: z.number().int().nonnegative(),
    costAvg: z.number().int().nonnegative().optional(), qty: z.number().int().optional(),
    reorderLevel: z.number().int().nonnegative().optional(), barcode: z.string().optional(),
    bulkUnit: z.string().optional(), bulkFactor: z.number().int().positive().optional(),
  })).mutation(({ ctx, input }): { id: number } => {
    const row = ctx.db.insert(items).values({
      branchId: 1, name: input.name, searchName: normalizeArabic(input.name), type: 'simple', unit: input.unit,
      bulkUnit: input.bulkUnit ?? null, bulkFactor: input.bulkFactor ?? null, barcode: input.barcode ?? null,
      price: input.price, costAvg: input.costAvg ?? 0, qty: input.qty ?? 0, reorderLevel: input.reorderLevel ?? 0,
    }).returning({ id: items.id }).get()
    return { id: row.id }
  }),

  updateItem: protectedProcedure.input(z.object({
    id: z.number().int().positive(), name: z.string().min(1).optional(), price: z.number().int().nonnegative().optional(),
    reorderLevel: z.number().int().nonnegative().optional(), barcode: z.string().optional(), isActive: z.boolean().optional(),
  })).mutation(({ ctx, input }) => {
    const it = ctx.db.select().from(items).where(eq(items.id, input.id)).get()
    if (!it) throw appError('NOT_FOUND', 'inventory.itemMissing')
    const set: any = {}
    if (input.name != null) { set.name = input.name; set.searchName = normalizeArabic(input.name) }
    if (input.price != null) set.price = input.price
    if (input.reorderLevel != null) set.reorderLevel = input.reorderLevel
    if (input.barcode != null) set.barcode = input.barcode
    if (input.isActive != null) set.isActive = input.isActive ? 1 : 0
    ctx.db.update(items).set(set).where(eq(items.id, input.id)).run()
  }),

  createModel: protectedProcedure.input(z.object({
    name: z.string().min(1), unit: z.string().min(1), price: z.number().int().nonnegative(),
    sizes: z.array(z.string().min(1)).min(1), colors: z.array(z.string().min(1)).min(1),
    reorderLevel: z.number().int().nonnegative().optional(),
    overrides: z.array(z.object({ size: z.string(), color: z.string(), priceOverride: z.number().int().nonnegative().optional(), barcode: z.string().optional() })).optional(),
  })).mutation(({ ctx, input }): { id: number; variantCount: number } => {
    return ctx.db.transaction((tx: any) => {
      const item = tx.insert(items).values({
        branchId: 1, name: input.name, searchName: normalizeArabic(input.name), type: 'model', unit: input.unit,
        price: input.price, costAvg: 0, qty: 0, reorderLevel: input.reorderLevel ?? 0,
      }).returning({ id: items.id }).get()
      let count = 0
      for (const size of input.sizes) for (const color of input.colors) {
        const ov = input.overrides?.find((o) => o.size === size && o.color === color)
        tx.insert(variants).values({
          itemId: item.id, size, color, barcode: ov?.barcode ?? null,
          priceOverride: ov?.priceOverride ?? null, costAvg: 0, qty: 0, reorderLevel: input.reorderLevel ?? null,
        }).run()
        count++
      }
      return { id: item.id, variantCount: count }
    })
  }),

  adjustStock: protectedProcedure.input(z.object({
    itemId: z.number().int().positive().optional(), variantId: z.number().int().positive().optional(),
    qtyDelta: z.number().int().refine((n) => n !== 0, 'nonzero'),
    reason: z.enum(['damage', 'count', 'other']), note: z.string().optional(),
  })).mutation(({ ctx, input }): { id: number } => {
    if ((input.itemId == null) === (input.variantId == null)) throw appError('VALIDATION', 'inventory.targetRequired')
    return ctx.db.transaction((tx: any) => {
      let snapshot: number
      if (input.itemId) {
        const it = tx.select().from(items).where(eq(items.id, input.itemId)).get()
        if (!it) throw appError('NOT_FOUND', 'inventory.itemMissing')
        snapshot = it.costAvg
        tx.update(items).set({ qty: it.qty + input.qtyDelta }).where(eq(items.id, input.itemId)).run()
      } else {
        const v = tx.select().from(variants).where(eq(variants.id, input.variantId!)).get()
        if (!v) throw appError('NOT_FOUND', 'inventory.variantMissing')
        snapshot = v.costAvg
        tx.update(variants).set({ qty: v.qty + input.qtyDelta }).where(eq(variants.id, input.variantId!)).run()
      }
      const row = tx.insert(stockAdjustments).values({
        branchId: 1, itemId: input.itemId ?? null, variantId: input.variantId ?? null,
        qtyDelta: input.qtyDelta, unitCostSnapshot: snapshot, valueDelta: valueDelta(input.qtyDelta, snapshot),
        reason: input.reason, note: input.note ?? null, createdAt: now(),
      }).returning({ id: stockAdjustments.id }).get()
      return { id: row.id }
    })
  }),
})
