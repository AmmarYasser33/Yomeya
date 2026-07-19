import { router } from './trpc'
import { settingsRouter } from '../routers/settings'
import { posRouter } from '../routers/pos'
import { inventoryRouter } from '../routers/inventory'
import { cashRouter } from '../routers/cash'
import { closeRouter } from '../routers/close'
import { backupRouter } from '../services/backup'
import { licenseRouter } from '../services/license'
import { partiesRouter } from '../routers/parties'
import { reportsRouter } from '../routers/reports'
import { printingRouter } from '../routers/printing'
import { updaterRouter } from '../routers/updater'
import { onboardingRouter } from '../routers/onboarding'
import { systemRouter } from '../routers/system'
import type { Ctx } from './context'

export { router, publicProcedure, protectedProcedure } from './trpc'

export const appRouter = router({
  settings: settingsRouter,
  pos: posRouter,
  inventory: inventoryRouter,
  cash: cashRouter,
  close: closeRouter,
  backup: backupRouter,
  license: licenseRouter,
  parties: partiesRouter,
  reports: reportsRouter,
  printing: printingRouter,
  updater: updaterRouter,
  onboarding: onboardingRouter,
  system: systemRouter,
})
export type AppRouter = typeof appRouter
export function createCaller(ctx: Ctx): ReturnType<typeof appRouter.createCaller> {
  return appRouter.createCaller(ctx)
}
