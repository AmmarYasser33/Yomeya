import { initTRPC } from '@trpc/server'
import superjson from 'superjson'
import type { Ctx } from './context'

const t = initTRPC.context<Ctx>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return { ...shape, data: { ...shape.data, app: error.cause } }
  },
})

export const router = t.router
export const publicProcedure = t.procedure
export const appRouter = router({})
export type AppRouter = typeof appRouter
export function createCaller(ctx: Ctx): ReturnType<typeof appRouter.createCaller> {
  return appRouter.createCaller(ctx)
}
