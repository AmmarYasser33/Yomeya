import { z } from 'zod'
import { router, protectedProcedure } from '../trpc/trpc'
import { businessDate, now } from '../lib/time'
import {
  daySummary, monthlyPnl, topItems, lowStock, debtAging, cashStatement,
} from '../reports/engine'
import { exportReportCsv } from '../reports/csv'

const periodSchema = z.union([
  z.object({ kind: z.literal('day'), date: z.string() }),
  z.object({ kind: z.literal('month'), month: z.string() }),
  z.object({ kind: z.literal('range'), fromMs: z.number().int(), toMs: z.number().int() }),
])

const reportNameSchema = z.enum(['daySummary', 'monthlyPnl', 'topItems', 'lowStock', 'debtAging', 'cashStatement'])

export const reportsRouter = router({
  daySummary: protectedProcedure
    .input(z.object({ date: z.string().optional() }))
    .query(({ ctx, input }) => daySummary(ctx.db, input.date ?? businessDate(now()))),

  monthlyPnl: protectedProcedure
    .input(z.object({ month: z.string() }))
    .query(({ ctx, input }) => monthlyPnl(ctx.db, input.month)),

  topItems: protectedProcedure
    .input(z.object({ period: periodSchema }))
    .query(({ ctx, input }) => topItems(ctx.db, input.period)),

  lowStock: protectedProcedure.query(({ ctx }) => lowStock(ctx.db)),

  debtAging: protectedProcedure.query(({ ctx }) => debtAging(ctx.db, now())),

  cashStatement: protectedProcedure
    .input(z.object({ filter: z.object({ fromMs: z.number().int().optional(), toMs: z.number().int().optional(), type: z.string().optional() }) }))
    .query(({ ctx, input }) => cashStatement(ctx.db, input.filter)),

  exportCsv: protectedProcedure
    .input(z.object({ report: reportNameSchema, period: periodSchema, dir: z.string() }))
    .mutation(({ ctx, input }) => ({ path: exportReportCsv(ctx.db, input.report, input.period, input.dir) })),
})
