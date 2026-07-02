import { it, expect, beforeEach, vi } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { appMeta } from '../../../src/main/db/schema'
import { eq } from 'drizzle-orm'
import { router } from '../../../src/main/trpc/router'
import { makeOnboardingRouter } from '../../../src/main/routers/onboarding'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db) })

const deps = {
  sticker: { toSvg: vi.fn((o: any) => `<g>${o.text}</g>`) },
  logs: { logFiles: () => ['/a.log', '/b.log'], readFile: (p: string) => `lines of ${p}`, appVersion: () => '1.0.0' },
}
const caller = () => router({ onboarding: makeOnboardingRouter(deps) }).createCaller({ db, token: null })

it('reports first-run not done initially, then done after completing', async () => {
  expect((await caller().onboarding.firstRunState()).done).toBe(false)
  await caller().onboarding.completeFirstRun()
  expect((await caller().onboarding.firstRunState()).done).toBe(true)
  expect(db.select().from(appMeta).where(eq(appMeta.key, 'onboarding_done')).get()?.value).toBe('1')
})

it('generates a sticker svg from specs', async () => {
  const out = await caller().onboarding.generateStickers({ specs: [{ label: 'L', code: '2001' }] })
  expect(out.svg).toContain('2001')
})

it('collects the last log files with a version header', async () => {
  const out = await caller().onboarding.collectLogs()
  expect(out.version).toBe('1.0.0')
  expect(out.combined).toContain('/a.log')
  expect(out.combined).toContain('/b.log')
})

it('produces a printable one-page guide html', async () => {
  const out = await caller().onboarding.printGuide()
  expect(out.html).toContain('dir="rtl"')
  expect(out.html).toContain('F9') // shortcuts reference
})
