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

it('rejects an oversize sticker batch (> 500 specs)', async () => {
  const specs = Array.from({ length: 501 }, (_, i) => ({ label: `L${i}`, code: String(i) }))
  await expect(caller().onboarding.generateStickers({ specs })).rejects.toThrow()
})

it('rejects a spec whose label or code is over its max length', async () => {
  await expect(caller().onboarding.generateStickers({ specs: [{ label: 'x'.repeat(81), code: '1' }] })).rejects.toThrow()
  await expect(caller().onboarding.generateStickers({ specs: [{ label: 'L', code: 'y'.repeat(65) }] })).rejects.toThrow()
})

it('accepts a within-bounds batch at the limits (500 specs, max-length label/code)', async () => {
  const specs = Array.from({ length: 500 }, () => ({ label: 'x'.repeat(80), code: 'y'.repeat(64) }))
  const out = await caller().onboarding.generateStickers({ specs })
  expect(out.svg).toBeTruthy()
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
