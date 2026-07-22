import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { router, publicProcedure, protectedProcedure } from '../trpc/trpc'
import { appMeta } from '../db/schema'
import { generateStickerSheet, type StickerDeps } from '../services/onboarding/sticker'
import { collectLogs, type LogDeps } from '../services/onboarding/logs'

const GUIDE_HTML = `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"></head><body>
<h1>دليل يومية السريع</h1>
<h2>الاختصارات</h2>
<ul><li>F2 كاش</li><li>F3 آجل</li><li>F4 خصم</li><li>F5 بيع سريع</li><li>F8 مرتجع</li><li>F9 تقفيل اليومية</li></ul>
<h2>خطوات التقفيلة</h2>
<ol><li>اضغط F9</li><li>عُدّ الفلوس واكتب المعدود</li><li>اعتمد التقفيلة</li></ol>
<h2>للمساعدة</h2><p>كلّمنا على واتساب</p>
</body></html>`

export function makeOnboardingRouter(deps: { sticker: StickerDeps; logs: LogDeps }) {
  return router({
    // Public: the Shell queries this reactively on every mount, before any PIN exists.
    firstRunState: publicProcedure.query(({ ctx }) => {
      const fr = ctx.db.select().from(appMeta).where(eq(appMeta.key, 'first_run_at')).get()
      const done = ctx.db.select().from(appMeta).where(eq(appMeta.key, 'onboarding_done')).get()
      return { firstRunAt: fr ? Number(fr.value) : null, done: done?.value === '1' }
    }),
    completeFirstRun: publicProcedure.mutation(({ ctx }) => {
      ctx.db.insert(appMeta).values({ key: 'onboarding_done', value: '1' })
        .onConflictDoUpdate({ target: appMeta.key, set: { value: '1' } }).run()
      return { done: true as const }
    }),
    generateStickers: protectedProcedure
      .input(z.object({ specs: z.array(z.object({ label: z.string().max(80), code: z.string().max(64) })).max(500) }))
      .mutation(({ input }) => ({ svg: generateStickerSheet(input.specs, deps.sticker) })),
    collectLogs: protectedProcedure.query(() => collectLogs(deps.logs)),
    printGuide: protectedProcedure.query(() => ({ html: GUIDE_HTML })),
  })
}

// onboarding is registered on the appRouter now (so renderer consumers are type-safe), but its real deps —
// bwip-js for the sticker SVG and electron-log/fs for log collection — are injected once at app startup.
// Until then the delegating methods throw, mirroring the license/updater `__set*Deps` seam. firstRunState/
// completeFirstRun/printGuide need no deps (ctx.db / a const) and work immediately.
let LIVE: { sticker: StickerDeps; logs: LogDeps } | null = null
export function __setOnboardingDeps(d: { sticker: StickerDeps; logs: LogDeps }): void { LIVE = d } // wired once at app startup
function od(): { sticker: StickerDeps; logs: LogDeps } {
  if (!LIVE) throw new Error('onboarding deps not wired')
  return LIVE
}

export const onboardingRouter = makeOnboardingRouter({
  sticker: { toSvg: (o) => od().sticker.toSvg(o) },
  logs: {
    logFiles: () => od().logs.logFiles(),
    readFile: (p) => od().logs.readFile(p),
    appVersion: () => od().logs.appVersion(),
  },
})
