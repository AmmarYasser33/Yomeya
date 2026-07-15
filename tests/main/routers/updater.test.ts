import { join } from 'path'
import { it, expect, vi } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { router } from '../../../src/main/trpc/router'
import { makeUpdaterRouter, genPreUpdatePath } from '../../../src/main/routers/updater'
import { createUpdater } from '../../../src/main/services/updater'

const db = openDb(':memory:')
runMigrations(db)
seed(db)

function updater() {
  return createUpdater({
    electronCheck: vi.fn().mockResolvedValue({ version: '2.0.0' }),
    download: vi.fn(), quitAndInstall: vi.fn(),
    snapshotNow: vi.fn().mockResolvedValue({ path: '/p' }),
    restoreSnapshot: vi.fn(),
    persistPendingSnapshot: vi.fn(),
  })
}
const caller = () => router({ updater: makeUpdaterRouter(updater()) }).createCaller({ db, token: null })

function callerWith(deps: Parameters<typeof createUpdater>[0]) {
  const u = createUpdater(deps)
  return router({ updater: makeUpdaterRouter(u) }).createCaller({ db, token: null })
}

it('check() reports an available version', async () => {
  expect((await caller().updater.check()).version).toBe('2.0.0')
})

it('status() returns idle before any check', async () => {
  expect((await caller().updater.status()).state).toBe('idle')
})

it('genPreUpdatePath joins the pre-update snapshot path', () => {
  expect(genPreUpdatePath('/data', 123)).toBe(join('/data', 'backups', 'pre-update', 'pre-123.db'))
})

it('download() on a fresh (never-checked) updater is a no-op guard', async () => {
  const c = callerWith({
    electronCheck: vi.fn().mockResolvedValue({ version: '2.0.0' }),
    download: vi.fn(), quitAndInstall: vi.fn(),
    snapshotNow: vi.fn().mockResolvedValue({ path: '/p' }),
    restoreSnapshot: vi.fn(),
    persistPendingSnapshot: vi.fn(),
  })
  expect((await c.updater.download()).state).toBe('idle')
})

it('download() after check() reaches downloaded with full progress', async () => {
  const c = callerWith({
    electronCheck: vi.fn().mockResolvedValue({ version: '2.0.0' }),
    download: vi.fn(async (onProgress: (pct: number) => void) => { onProgress(50); onProgress(100) }),
    quitAndInstall: vi.fn(),
    snapshotNow: vi.fn().mockResolvedValue({ path: '/p' }),
    restoreSnapshot: vi.fn(),
    persistPendingSnapshot: vi.fn(),
  })
  expect((await c.updater.check()).state).toBe('available')
  const result = await c.updater.download()
  expect(result.state).toBe('downloaded')
  expect(result.version).toBe('2.0.0')
  expect(result.progress).toBe(100)
})

it('install() delegates to snapshotNow, persistPendingSnapshot, and quitAndInstall', async () => {
  const persistPendingSnapshot = vi.fn()
  const quitAndInstall = vi.fn()
  const snapshotNow = vi.fn().mockResolvedValue({ path: '/p' })
  const c = callerWith({
    electronCheck: vi.fn().mockResolvedValue({ version: '2.0.0' }),
    download: vi.fn(),
    quitAndInstall,
    snapshotNow,
    restoreSnapshot: vi.fn(),
    persistPendingSnapshot,
  })
  expect(await c.updater.install()).toEqual({ ok: true })
  expect(snapshotNow).toHaveBeenCalled()
  expect(persistPendingSnapshot).toHaveBeenCalledWith('/p')
  expect(quitAndInstall).toHaveBeenCalled()
})
