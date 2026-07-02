import { it, expect, vi } from 'vitest'
import { createUpdater, runPostUpdateMigration, type UpdaterDeps } from '../../../src/main/services/updater'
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
