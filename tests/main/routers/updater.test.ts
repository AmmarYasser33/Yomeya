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

it('check() reports an available version', async () => {
  expect((await caller().updater.check()).version).toBe('2.0.0')
})

it('status() returns idle before any check', async () => {
  expect((await caller().updater.status()).state).toBe('idle')
})

it('genPreUpdatePath joins the pre-update snapshot path', () => {
  expect(genPreUpdatePath('/data', 123)).toBe(join('/data', 'backups', 'pre-update', 'pre-123.db'))
})
