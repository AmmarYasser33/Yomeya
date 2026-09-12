import { it, expect, vi } from 'vitest'
import { createUpdater, runPostUpdateMigration, bootMigrate, type UpdaterDeps } from '../../../src/main/services/updater'
import { buildUpdaterDeps } from '../../../src/main/routers/updater'
import { openDb } from '../../../src/main/db/client'

function deps(over: Partial<UpdaterDeps> = {}): UpdaterDeps {
  return {
    electronCheck: vi.fn().mockResolvedValue({ version: '1.2.0' }),
    download: vi.fn().mockImplementation(async (cb) => { cb(100) }),
    quitAndInstall: vi.fn(),
    snapshotNow: vi.fn().mockResolvedValue({ path: '/snap/pre.db' }),
    restoreSnapshot: vi.fn().mockResolvedValue(undefined),
    persistPendingSnapshot: vi.fn(),
    ...over,
  }
}

it('reports an available update after a check', async () => {
  const u = createUpdater(deps())
  expect((await u.check()).state).toBe('available')
  expect(u.getStatus().version).toBe('1.2.0')
})

it('reports idle when no update is available', async () => {
  const u = createUpdater(deps({ electronCheck: vi.fn().mockResolvedValue(null) }))
  expect((await u.check()).state).toBe('idle')
})

it('takes a mandatory snapshot before installing, persists its path, then quits to install', async () => {
  const d = deps()
  const u = createUpdater(d)
  await u.check(); await u.downloadUpdate()
  const r = await u.installNow()
  expect(r.ok).toBe(true)
  expect((d.snapshotNow as any).mock.invocationCallOrder[0]).toBeLessThan((d.persistPendingSnapshot as any).mock.invocationCallOrder[0])
  expect(d.persistPendingSnapshot).toHaveBeenCalledWith('/snap/pre.db')        // survives the restart
  expect((d.persistPendingSnapshot as any).mock.invocationCallOrder[0]).toBeLessThan((d.quitAndInstall as any).mock.invocationCallOrder[0])
})

it('does not persist a snapshot path when the pre-install snapshot fails', async () => {
  const d = deps({ snapshotNow: vi.fn().mockRejectedValue(new Error('disk full')) })
  const u = createUpdater(d)
  await u.check(); await u.downloadUpdate()
  await u.installNow()
  expect(d.persistPendingSnapshot).not.toHaveBeenCalled()
})

it('refuses to install when the pre-install snapshot fails', async () => {
  const d = deps({ snapshotNow: vi.fn().mockRejectedValue(new Error('disk full')) })
  const u = createUpdater(d)
  await u.check(); await u.downloadUpdate()
  const r = await u.installNow()
  expect(r.ok).toBe(false)
  expect(d.quitAndInstall).not.toHaveBeenCalled()
})

it('rolls back to the pre-update snapshot when the post-update migration fails', async () => {
  const db = openDb(':memory:')
  const restoreSnapshot = vi.fn().mockResolvedValue(undefined)
  // inject a throwing migrate stub — no process.cwd mutation
  const migrate = vi.fn(() => { throw new Error('bad migration') })
  const res = await runPostUpdateMigration(db, '/snap/pre.db', { restoreSnapshot, migrate })
  expect(res).toEqual({ ok: false, rolledBack: true })
  expect(restoreSnapshot).toHaveBeenCalledWith('/snap/pre.db')
})

it('returns ok:true without rolling back when the migration succeeds', async () => {
  const db = openDb(':memory:')
  const restoreSnapshot = vi.fn().mockResolvedValue(undefined)
  const migrate = vi.fn(() => {}) // succeeds
  const res = await runPostUpdateMigration(db, '/snap/pre.db', { restoreSnapshot, migrate })
  expect(res).toEqual({ ok: true, rolledBack: false })
  expect(restoreSnapshot).not.toHaveBeenCalled()
})

it('surfaces the error when recovery itself fails (restoreSnapshot throws)', async () => {
  const db = openDb(':memory:')
  const restoreSnapshot = vi.fn().mockRejectedValue(new Error('restore failed'))
  const migrate = vi.fn(() => { throw new Error('bad migration') })
  // recovery-of-recovery is not silently swallowed
  await expect(runPostUpdateMigration(db, '/snap/pre.db', { restoreSnapshot, migrate })).rejects.toThrow('restore failed')
  expect(restoreSnapshot).toHaveBeenCalledWith('/snap/pre.db')
})

it('checks immediately on launch then repeats after the interval (quiet 6h schedule)', () => {
  vi.useFakeTimers()
  const electronCheck = vi.fn().mockResolvedValue(null)
  const u = createUpdater(deps({ electronCheck }))
  const stop = u.startSchedule(6 * 60 * 60 * 1000)
  expect(electronCheck).toHaveBeenCalledTimes(1)      // immediate check on launch
  vi.advanceTimersByTime(6 * 60 * 60 * 1000)
  expect(electronCheck).toHaveBeenCalledTimes(2)      // one repeat after 6h
  vi.advanceTimersByTime(6 * 60 * 60 * 1000)
  expect(electronCheck).toHaveBeenCalledTimes(3)
  stop()
  vi.advanceTimersByTime(6 * 60 * 60 * 1000)
  expect(electronCheck).toHaveBeenCalledTimes(3)      // stopped: no further checks
  vi.useRealTimers()
})

function bootMigrateDeps(over: Partial<Parameters<typeof bootMigrate>[1]> = {}): Parameters<typeof bootMigrate>[1] {
  return {
    getPending: vi.fn(() => null),
    migrate: vi.fn(),
    restoreSnapshot: vi.fn().mockResolvedValue(undefined),
    clearPending: vi.fn(),
    ...over,
  }
}

it('bootMigrate: runs the normal migration and skips rollback machinery when nothing is pending', async () => {
  const db = openDb(':memory:')
  const d = bootMigrateDeps({ getPending: vi.fn(() => null) })
  const res = await bootMigrate(db, d)
  expect(d.migrate).toHaveBeenCalledTimes(1)
  expect(d.clearPending).not.toHaveBeenCalled()
  expect(d.restoreSnapshot).not.toHaveBeenCalled()
  expect(res).toEqual({ rolledBack: false })
})

it('bootMigrate: treats a throwing getPending as no-pending (fresh-install resilience)', async () => {
  const db = openDb(':memory:')
  const d = bootMigrateDeps({ getPending: vi.fn(() => { throw new Error('no such table: app_meta') }) })
  const res = await bootMigrate(db, d)
  expect(d.migrate).toHaveBeenCalledTimes(1)
  expect(d.restoreSnapshot).not.toHaveBeenCalled()
  expect(d.clearPending).not.toHaveBeenCalled()
  expect(res).toEqual({ rolledBack: false })
})

it('bootMigrate: pending + migrate ok clears the pending flag and does not roll back', async () => {
  const db = openDb(':memory:')
  const d = bootMigrateDeps({ getPending: vi.fn(() => '/snap/pre.db'), migrate: vi.fn() })
  const res = await bootMigrate(db, d)
  expect(d.migrate).toHaveBeenCalledTimes(1)
  expect(d.clearPending).toHaveBeenCalledTimes(1)
  expect(d.restoreSnapshot).not.toHaveBeenCalled()
  expect(res).toEqual({ rolledBack: false })
})

it('bootMigrate: pending + migrate throws restores the snapshot and reports rolledBack', async () => {
  const db = openDb(':memory:')
  const d = bootMigrateDeps({
    getPending: vi.fn(() => '/snap/pre.db'),
    migrate: vi.fn(() => { throw new Error('bad migration') }),
  })
  const res = await bootMigrate(db, d)
  expect(d.restoreSnapshot).toHaveBeenCalledWith('/snap/pre.db')
  expect(d.clearPending).not.toHaveBeenCalled()
  expect(res).toEqual({ rolledBack: true })
})

it('bootMigrate: propagates when the snapshot restore itself throws (no swallow)', async () => {
  const db = openDb(':memory:')
  const d = bootMigrateDeps({
    getPending: vi.fn(() => '/snap/pre.db'),
    migrate: vi.fn(() => { throw new Error('bad migration') }),
    restoreSnapshot: vi.fn().mockRejectedValue(new Error('restore failed')),
  })
  await expect(bootMigrate(db, d)).rejects.toThrow('restore failed')
  expect(d.clearPending).not.toHaveBeenCalled()
})

it('a build with no update feed reports no update, not a failure to look', async () => {
  // This release ships no publish target, so electron-builder writes no app-update.yml. Calling
  // through to electron-updater would throw on every boot and leave a permanent amber "we cannot
  // check" chip on the safety strip — an alarm about nothing, on the screen that exists to reassure.
  const deps = buildUpdaterDeps(
    async () => ({ path: 'unused' }),
    async () => {},
    () => {},
    false,
  )
  await expect(deps.electronCheck()).resolves.toBeNull()

  // and the status the panel renders is idle, never error
  const updater = createUpdater({ ...deps, electronCheck: deps.electronCheck })
  expect(await updater.check()).toEqual({ state: 'idle' })
})
