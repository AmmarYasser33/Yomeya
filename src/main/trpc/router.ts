import { router } from './trpc'
import { settingsRouter } from '../routers/settings'
import type { Ctx } from './context'

export { router, publicProcedure, protectedProcedure } from './trpc'

export const appRouter = router({
  settings: settingsRouter,
})
export type AppRouter = typeof appRouter
export function createCaller(ctx: Ctx): ReturnType<typeof appRouter.createCaller> {
  return appRouter.createCaller(ctx)
}
