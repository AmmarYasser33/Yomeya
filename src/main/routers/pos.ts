// src/main/routers/pos.ts
import { z } from 'zod'
import { sql, eq, and, desc } from 'drizzle-orm'
import { router, publicProcedure } from '../trpc/trpc'
import { items, variants, settings, invoices, invoiceLines, dayCloses } from '../db/schema'
import { normalizeArabic } from '../lib/arabic-normalize'
import { appError } from '../trpc/errors'
import { now, businessDate } from '../lib/time'
import { recordMovement, bumpCounter, addToCustomerBalance, assertDayOpen } from '../lib/cash-core'
import { invoiceSubtotal, discountAmount, distributeDiscount, provisionalCost } from '../lib/sale-math'
import { weightedAverage } from '../lib/cost'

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
  name: string; size: string | null; color: string | null
  price: number; costAvg: number; qty: number; barcode: string | null
}
export interface QuickItemTile { itemId: number; name: string; price: number }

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
  // Balance is enforced in Plan 1's saveSale BODY (it computes `total` and throws pos.errors.unbalanced).
  // `total` is NOT a schema field, so it cannot be a .refine() predicate. Phase 2 replaces the two
  // cash-only pins with ONE refine — credit requires a customer:
  .refine((d) => d.onCredit === 0 || d.customerId != null, {
    message: 'pos.errors.creditNeedsCustomer', // appended to the pos namespace in V2.1-4
    path: ['customerId'],
  })

const returnDraftSchema = z.object({
  branchId: z.number().int().positive(),
  refInvoiceId: z.number().int().positive().optional(),
  lines: z.array(z.object({
    itemId: z.number().int().positive().optional(),
    variantId: z.number().int().positive().optional(),
    description: z.string().min(1).optional(),
    qty: z.number().int().positive(),
  })).default([]),
  freeLines: z.array(z.object({
    description: z.string().min(1), qty: z.number().int().positive(), unitPrice: z.number().int().nonnegative(),
  })).optional(),
})

function settingValue(db: any, key: string): string | null {
  const row = db.select().from(settings).where(eq(settings.key, key)).get()
  return row ? row.value : null
}

export function loadInvoiceDetail(db: any, id: number): InvoiceDetail {
  const inv = db.select().from(invoices).where(eq(invoices.id, id)).get()
  const lineRows = db.select().from(invoiceLines).where(eq(invoiceLines.invoiceId, id)).all()
  const lines: InvoiceDetailLine[] = lineRows.map((l: any) => {
    let name = l.description ?? ''
    if (l.itemId) name = db.select().from(items).where(eq(items.id, l.itemId)).get()?.name ?? ''
    else if (l.variantId) {
      const v = db.select().from(variants).where(eq(variants.id, l.variantId)).get()
      const p = v ? db.select().from(items).where(eq(items.id, v.itemId)).get() : null
      name = [p?.name, v?.size, v?.color].filter(Boolean).join(' ')
    }
    return {
      id: l.id, itemId: l.itemId, variantId: l.variantId, description: l.description,
      qty: l.qty, unitPrice: l.unitPrice, unitCost: l.unitCost, total: l.total, name,
    }
  })
  return {
    id: inv.id, no: inv.no, kind: inv.kind, refInvoiceId: inv.refInvoiceId,
    customerId: inv.customerId, subtotal: inv.subtotal, discountKind: inv.discountKind,
    discountValue: inv.discountValue, total: inv.total, paidCash: inv.paidCash,
    onCredit: inv.onCredit, createdAt: inv.createdAt, lines,
  }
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
              kind: 'variant', itemId: it.id, variantId: v.id, name: it.name, size: v.size, color: v.color,
              price: v.priceOverride ?? it.price, costAvg: v.costAvg, qty: v.qty, barcode: v.barcode,
            })
          }
        } else {
          hits.push({
            kind: 'item', itemId: it.id, variantId: null, name: it.name, size: null, color: null,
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
          kind: 'variant', itemId: parent.id, variantId: v.id, name: parent.name, size: v.size, color: v.color,
          price: v.priceOverride ?? parent.price, costAvg: v.costAvg, qty: v.qty, barcode: v.barcode,
        })
      }
      return hits
    }),

  // The sale screen's quick grid: the shop's best-selling active items (most units sold first), so the
  // common products are one tap away. Falls back to listing active items when there's little/no sales
  // history yet — so a freshly stocked shop still sees tiles instead of an empty grid. Public, because
  // the POS (and this grid) must work in sales-only / books-locked mode.
  quickItems: publicProcedure.query(({ ctx }): QuickItemTile[] => {
    const sold = sql<number>`COALESCE(SUM(CASE WHEN ${invoices.kind} = 'sale' THEN ${invoiceLines.qty} ELSE 0 END), 0)`
    return ctx.db
      .select({ itemId: items.id, name: items.name, price: items.price })
      .from(items)
      .leftJoin(invoiceLines, eq(invoiceLines.itemId, items.id))
      .leftJoin(invoices, eq(invoices.id, invoiceLines.invoiceId))
      .where(eq(items.isActive, 1))
      .groupBy(items.id)
      .orderBy(desc(sold), desc(items.id))
      .limit(12)
      .all()
  }),

  // Public so the POS — which runs in sales-only mode without the books unlocked — can tell whether
  // today's business day is already closed. While closed, saveSale/saveReturn reject with
  // close.dayLocked, so the screen pre-empts with a banner instead of letting the owner hit the error.
  dayStatus: publicProcedure.query(({ ctx }): { closed: boolean; businessDate: string } => {
    const bd = businessDate(now())
    const closed = ctx.db.select().from(dayCloses)
      .where(and(eq(dayCloses.branchId, 1), eq(dayCloses.businessDate, bd))).get()
    return { closed: Boolean(closed), businessDate: bd }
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

  getInvoice: publicProcedure.input(z.object({ id: z.number().int().positive() }))
    .query(({ ctx, input }): InvoiceDetail => {
      const inv = ctx.db.select().from(invoices).where(eq(invoices.id, input.id)).get()
      if (!inv) throw appError('NOT_FOUND', 'pos.invoiceMissing')
      return loadInvoiceDetail(ctx.db, input.id)
    }),

  findReturnable: publicProcedure.input(z.object({ q: z.string() }))
    .query(({ ctx, input }): InvoiceDetail[] => {
      const raw = input.q.trim()
      const asNo = Number(raw)
      const norm = normalizeArabic(raw)
      const sales = ctx.db.select().from(invoices).where(eq(invoices.kind, 'sale')).all()
      // an invoice matches when its number equals q, OR one of its lines is an item
      // whose normalized name contains the normalized query. Empty q lists the most recent.
      const matchedIds = new Set<number>()
      for (const r of sales) {
        if (raw === '' || (Number.isFinite(asNo) && r.no === asNo)) { matchedIds.add(r.id); continue }
        if (norm === '') continue
        const lineRows = ctx.db.select().from(invoiceLines).where(eq(invoiceLines.invoiceId, r.id)).all()
        for (const l of lineRows) {
          if (!l.itemId) continue
          const it = ctx.db.select().from(items).where(eq(items.id, l.itemId)).get()
          if (it && it.searchName.includes(norm)) { matchedIds.add(r.id); break }
        }
      }
      return sales
        .filter((r: any) => matchedIds.has(r.id))
        .sort((a: any, b: any) => b.createdAt - a.createdAt)
        .slice(0, 20)
        .map((r: any) => loadInvoiceDetail(ctx.db, r.id))
    }),

  // The cash-only restriction lives in saleDraftSchema's .refine(); Phase 2 relaxes only that.
  // This body writes the real customerId/onCredit and wires the credit leg so Phase 2 needs
  // no money-path change.
  saveSale: publicProcedure.input(saleDraftSchema).mutation(({ ctx, input }): { invoice: InvoiceDetail } => {
    const lineTotals = input.lines.map((l) => l.qty * l.unitPrice)
    const subtotal = invoiceSubtotal(input.lines)
    const discount = input.discountKind && input.discountValue
      ? discountAmount(subtotal, input.discountKind, input.discountValue) : 0
    const total = subtotal - discount
    if (input.paidCash + input.onCredit !== total) throw appError('VALIDATION', 'pos.errors.unbalanced')
    const shares = distributeDiscount(lineTotals, discount)

    const ts = now()
    const id = ctx.db.transaction((tx: any) => {
      // A credit-only sale never reaches recordMovement (its internal day guard), so guard the day
      // here too — otherwise a no-cash sale could mutate stock/counters/customer balance after close.
      assertDayOpen(tx, input.branchId, businessDate(ts))
      const no = bumpCounter(tx, input.branchId, 'sale')
      const inserted = tx.insert(invoices).values({
        branchId: input.branchId, no, kind: 'sale', customerId: input.customerId ?? null,
        subtotal, discountKind: input.discountKind ?? null, discountValue: discount || null,
        total, paidCash: input.paidCash, onCredit: input.onCredit, createdAt: ts,
      }).returning({ id: invoices.id }).get()

      input.lines.forEach((line, idx) => {
        let cost = 0
        let provisional = 0
        // Exactly one target per line (il_one_target): a variant wins over its parent item id, and a
        // free line keeps only its description. The sale screen carries a line's display name as
        // `description` even for item/variant lines, so drop it here unless the line is truly free.
        const variantId = line.variantId ?? null
        const itemId = variantId === null ? (line.itemId ?? null) : null
        if (variantId !== null) {
          const v = tx.select().from(variants).where(eq(variants.id, variantId)).get()
          if (!v) throw appError('NOT_FOUND', 'pos.variantMissing')
          cost = v.costAvg
          provisional = provisionalCost(v.qty) ? 1 : 0
          tx.update(variants).set({ qty: v.qty - line.qty }).where(eq(variants.id, variantId)).run()
        } else if (itemId !== null) {
          const it = tx.select().from(items).where(eq(items.id, itemId)).get()
          if (!it) throw appError('NOT_FOUND', 'pos.itemMissing')
          cost = it.costAvg
          // Snapshot read BEFORE decrement: stock <= 0 at this point => provisional flag
          provisional = provisionalCost(it.qty) ? 1 : 0
          tx.update(items).set({ qty: it.qty - line.qty }).where(eq(items.id, itemId)).run()
        }
        const net = lineTotals[idx] - shares[idx]
        tx.insert(invoiceLines).values({
          invoiceId: inserted.id,
          itemId,
          variantId,
          description: itemId === null && variantId === null ? (line.description ?? null) : null,
          qty: line.qty, unitPrice: line.unitPrice,
          unitCost: cost, total: net, provisionalCost: provisional,
        }).run()
      })

      if (input.paidCash > 0) {
        recordMovement(tx, {
          branchId: input.branchId, type: 'sale_cash', amount: input.paidCash,
          refKind: 'invoice', refId: inserted.id, createdAt: ts,
        })
      }
      // credit leg — wired now so Phase 2 only relaxes the schema refine, never the money path
      if (input.onCredit > 0 && input.customerId != null) {
        addToCustomerBalance(tx, input.customerId, input.onCredit)
      }
      return inserted.id
    })

    return { invoice: loadInvoiceDetail(ctx.db, id) }
  }),

  saveReturn: publicProcedure.input(returnDraftSchema).mutation(({ ctx, input }): { invoice: InvoiceDetail } => {
    const hasRef = input.refInvoiceId != null
    if (!hasRef && !(input.freeLines && input.freeLines.length > 0)) throw appError('VALIDATION', 'pos.emptyReturn')

    const ts = now()
    const id = ctx.db.transaction((tx: any) => {
      // A fully-credit return refunds entirely to the customer book (cash_part 0) and never reaches
      // recordMovement, so guard the day here too — a no-cash return must not mutate a closed day.
      assertDayOpen(tx, input.branchId, businessDate(ts))
      // resolve return lines into { …, qty<0, unitPrice (gross, for display), unitCost, lineRefund<0 }.
      // lineRefund is the NET amount being refunded for this return line — prorated from the ORIGINAL
      // line's stored net total (which is already net of the distributed invoice discount), so a
      // discounted sale never over-refunds. For a free (invoice-less) line, net = qty*unitPrice.
      type RL = {
        itemId: number | null; variantId: number | null; description: string | null
        qty: number; unitPrice: number; unitCost: number; lineRefund: number
      }
      const resolved: RL[] = []
      // credit-routing inputs (Phase 2): default to cash-only; set from the referenced sale below.
      let origCustomerId: number | null = null
      let origOnCredit = 0
      let priorCreditReturned = 0

      if (hasRef) {
        const orig = tx.select().from(invoices).where(eq(invoices.id, input.refInvoiceId!)).get()
        if (!orig || orig.kind !== 'sale') throw appError('NOT_FOUND', 'pos.invoiceMissing')
        const origLines = tx.select().from(invoiceLines).where(eq(invoiceLines.invoiceId, orig.id)).all()
        // already-returned quantities for this ref
        const priorReturns = tx.select().from(invoices).where(eq(invoices.refInvoiceId, orig.id)).all()
        origCustomerId = orig.customerId
        origOnCredit = orig.onCredit
        // credit already refunded against this invoice = −Σ(on_credit) of its prior return invoices.
        priorCreditReturned = priorReturns.reduce((s: number, pr: any) => s + (pr.onCredit < 0 ? -pr.onCredit : 0), 0)
        const returnedQty = new Map<string, number>()
        for (const pr of priorReturns) {
          for (const pl of tx.select().from(invoiceLines).where(eq(invoiceLines.invoiceId, pr.id)).all()) {
            const key = `${pl.itemId ?? ''}|${pl.variantId ?? ''}|${pl.description ?? ''}`
            returnedQty.set(key, (returnedQty.get(key) ?? 0) + Math.abs(pl.qty))
          }
        }
        for (const want of input.lines) {
          const match = origLines.find((ol: any) =>
            (want.itemId ?? null) === ol.itemId && (want.variantId ?? null) === ol.variantId)
          if (!match) throw appError('NOT_FOUND', 'pos.lineMissing')
          const key = `${match.itemId ?? ''}|${match.variantId ?? ''}|${match.description ?? ''}`
          const soldQty = Math.abs(match.qty)
          const alreadyReturned = returnedQty.get(key) ?? 0
          const remaining = soldQty - alreadyReturned
          if (want.qty > remaining) throw appError('VALIDATION', 'pos.returnOverCap')
          // Prorate the line's stored NET total over the units NOT yet returned, then take this
          // return's share; integer floor with the residue on the LAST unit so a full return of the
          // line refunds exactly its net total (no over- or under-refund on discounted sales).
          const netTotal = match.total // already net of the distributed invoice discount
          const refundedSoFar = alreadyReturned === 0
            ? 0
            : Math.floor((netTotal * alreadyReturned) / soldQty)
          const refundedAfter = Math.floor((netTotal * (alreadyReturned + want.qty)) / soldQty)
          const lineNet = refundedAfter - refundedSoFar // exact remainder lands on the final units
          resolved.push({
            itemId: match.itemId, variantId: match.variantId, description: match.description,
            qty: -want.qty, unitPrice: match.unitPrice, unitCost: match.unitCost, lineRefund: -lineNet,
          })
        }
      }
      for (const fl of input.freeLines ?? []) {
        resolved.push({
          itemId: null, variantId: null, description: fl.description,
          qty: -fl.qty, unitPrice: fl.unitPrice, unitCost: 0, lineRefund: -(fl.qty * fl.unitPrice),
        })
      }
      if (resolved.length === 0) throw appError('VALIDATION', 'pos.emptyReturn')

      const subtotal = resolved.reduce((s, l) => s + l.lineRefund, 0) // negative (net of discount)
      const total = subtotal
      // Split the refund: when the original sale was on credit, refund the credit part first —
      // capped at the credit still outstanding on that invoice — and only the remainder as cash.
      // A cash original (origOnCredit === 0 ⇒ remainingCredit 0) routes everything to cash, so this is
      // byte-identical to Phase 1 until credit sales exist.
      const refund = -total // positive magnitude
      const remainingCredit = Math.max(0, origOnCredit - priorCreditReturned)
      const creditPart = origCustomerId != null ? Math.min(refund, remainingCredit) : 0
      const cashPart = refund - creditPart
      const no = bumpCounter(tx, input.branchId, 'return')
      const inserted = tx.insert(invoices).values({
        branchId: input.branchId, no, kind: 'return', refInvoiceId: input.refInvoiceId ?? null,
        customerId: creditPart > 0 ? origCustomerId : null, subtotal, discountKind: null, discountValue: null,
        // mirror-negative header; CHECK paidCash + on_credit = total holds: -cashPart + -creditPart = total.
        total, paidCash: -cashPart, onCredit: -creditPart, createdAt: ts,
      }).returning({ id: invoices.id }).get()

      for (const l of resolved) {
        tx.insert(invoiceLines).values({
          invoiceId: inserted.id, itemId: l.itemId, variantId: l.variantId, description: l.description,
          qty: l.qty, unitPrice: l.unitPrice, unitCost: l.unitCost, total: l.lineRefund,
        }).run()
        const retQty = -l.qty // positive units back into stock
        if (l.itemId) {
          const it = tx.select().from(items).where(eq(items.id, l.itemId)).get()
          const newAvg = weightedAverage(it.qty, it.costAvg, retQty, l.unitCost)
          tx.update(items).set({ qty: it.qty + retQty, costAvg: newAvg }).where(eq(items.id, l.itemId)).run()
        } else if (l.variantId) {
          const v = tx.select().from(variants).where(eq(variants.id, l.variantId)).get()
          const newAvg = weightedAverage(v.qty, v.costAvg, retQty, l.unitCost)
          tx.update(variants).set({ qty: v.qty + retQty, costAvg: newAvg }).where(eq(variants.id, l.variantId)).run()
        }
      }

      // credit part shrinks the customer's book (a negative charge); cash part leaves the drawer.
      if (creditPart > 0 && origCustomerId != null) addToCustomerBalance(tx, origCustomerId, -creditPart)
      if (cashPart > 0) {
        recordMovement(tx, {
          branchId: input.branchId, type: 'return_refund', amount: cashPart, // positive outflow
          refKind: 'invoice', refId: inserted.id, createdAt: ts,
        })
      }
      return inserted.id
    })

    return { invoice: loadInvoiceDetail(ctx.db, id) }
  }),
})
