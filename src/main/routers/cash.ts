import { z } from 'zod'
import { eq, asc } from 'drizzle-orm'
import { router, protectedProcedure } from '../trpc/trpc'
import { appError } from '../trpc/errors'
import { cashMovements } from '../db/schema'
import { recordMovement, drawerBalance, signedAmount, type RecordMovementInput } from '../lib/cash-core'
import { assertWritable } from '../services/license'
import { now } from '../lib/time'

const BRANCH = 1

export interface Movement {
  id: number; type: RecordMovementInput['type']; amount: number
  refKind: string | null; refId: number | null; reversesMovementId: number | null
  expenseCategory: string | null; note: string | null; dayCloseId: number | null
  createdAt: number; runningBalance: number
}

export const cashRouter = router({
  drawerBalance: protectedProcedure.query(({ ctx }) => drawerBalance(ctx.db, BRANCH)),

  listMovements: protectedProcedure.input(z.object({ filter: z.string().optional() }))
    .query(({ ctx }): Movement[] => {
      const rows = ctx.db.select().from(cashMovements)
        .where(eq(cashMovements.branchId, BRANCH))
        .orderBy(asc(cashMovements.createdAt), asc(cashMovements.id)).all()
      let run = 0
      return rows.map((m: any) => { run += signedAmount(m.type, m.amount); return { ...m, runningBalance: run } })
    }),

  deposit: protectedProcedure.input(z.object({ amount: z.number().int().positive(), note: z.string().optional() }))
    .mutation(({ ctx, input }): { id: number } => {
      assertWritable(ctx.db)
      return ctx.db.transaction((tx: any) => recordMovement(tx, {
        branchId: BRANCH, type: 'opening_deposit', amount: input.amount, note: input.note, createdAt: now(),
      }))
    }),

  ownerDraw: protectedProcedure.input(z.object({ amount: z.number().int().positive(), note: z.string().optional() }))
    .mutation(({ ctx, input }): { id: number } => {
      assertWritable(ctx.db)
      return ctx.db.transaction((tx: any) => recordMovement(tx, {
        branchId: BRANCH, type: 'owner_draw', amount: input.amount, note: input.note, createdAt: now(),
      }))
    }),

  reverse: protectedProcedure.input(z.object({ movementId: z.number().int().positive(), note: z.string().min(1) }))
    .mutation(({ ctx, input }): { id: number } => {
      assertWritable(ctx.db)
      return ctx.db.transaction((tx: any) => {
        const orig = tx.select().from(cashMovements).where(eq(cashMovements.id, input.movementId)).get()
        if (!orig) throw appError('NOT_FOUND', 'cash.movementMissing')
        return recordMovement(tx, {
          branchId: orig.branchId, type: orig.type, amount: -orig.amount,
          reversesMovementId: orig.id, note: input.note, createdAt: now(),
        })
      })
    }),

  recordExpense: protectedProcedure
    .input(z.object({
      amount: z.number().int().positive(),
      category: z.enum(['rent', 'electricity', 'wages', 'transport', 'other']).default('other'),
      note: z.string().optional(),
    }))
    .mutation(({ ctx, input }): { id: number } => {
      assertWritable(ctx.db)
      const ts = now()
      return ctx.db.transaction((tx) => {
        const { id } = recordMovement(tx as any, {
          branchId: BRANCH, type: 'expense', amount: input.amount,
          expenseCategory: input.category, note: input.note, createdAt: ts,
        })
        return { id }
      })
    }),
})
