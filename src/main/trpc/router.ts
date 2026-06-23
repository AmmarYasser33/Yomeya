import { router } from './trpc'
import { settingsRouter } from '../routers/settings'
import { posRouter } from '../routers/pos'
import { inventoryRouter } from '../routers/inventory'
import type { Ctx } from './context'

export { router, publicProcedure, protectedProcedure } from './trpc'

export const appRouter = router({
  settings: settingsRouter,
  pos: posRouter,
  inventory: inventoryRouter,
})
export type AppRouter = typeof appRouter
export function createCaller(ctx: Ctx): ReturnType<typeof appRouter.createCaller> {
  return appRouter.createCaller(ctx)
}
