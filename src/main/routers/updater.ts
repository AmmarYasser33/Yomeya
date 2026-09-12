import { join } from 'path'
import { router, protectedProcedure } from '../trpc/trpc'
import { createUpdater, type UpdaterDeps, type UpdaterStatus } from '../services/updater'

export function genPreUpdatePath(baseDir: string, ts: number): string {
  return join(baseDir, 'backups', 'pre-update', `pre-${ts}.db`)
}

export function makeUpdaterRouter(updater: ReturnType<typeof createUpdater>) {
  return router({
    check: protectedProcedure.mutation(async (): Promise<UpdaterStatus> => updater.check()),
    status: protectedProcedure.query((): UpdaterStatus => updater.getStatus()),
    download: protectedProcedure.mutation(async (): Promise<UpdaterStatus> => updater.downloadUpdate()),
    install: protectedProcedure.mutation(async (): Promise<{ ok: boolean }> => updater.installNow()),
  })
}

export function buildUpdaterDeps(
  snapshotNow: () => Promise<{ path: string }>,
  restoreSnapshot: (path: string) => Promise<void>,
  persistPendingSnapshot: (path: string) => void,
  hasFeed: boolean,
): UpdaterDeps {
  return {
    async electronCheck() {
      // A build with no update feed has nothing to find, which is not the same as failing to look.
      // Letting the check throw would leave a permanent amber "we cannot check" chip on the one
      // screen whose whole job is to answer «بياناتي في أمان؟» — an alarm about nothing.
      if (!hasFeed) return null
      const { autoUpdater } = await import('electron-updater')
      autoUpdater.autoDownload = false
      const r = await autoUpdater.checkForUpdates()
      return r?.updateInfo ? { version: r.updateInfo.version } : null
    },
    async download(onProgress) {
      const { autoUpdater } = await import('electron-updater')
      autoUpdater.removeAllListeners('download-progress')
      autoUpdater.on('download-progress', (p) => onProgress(Math.round(p.percent)))
      await autoUpdater.downloadUpdate()
    },
    async quitAndInstall() {
      const { autoUpdater } = await import('electron-updater')
      autoUpdater.quitAndInstall()
    },
    snapshotNow,
    restoreSnapshot,
    persistPendingSnapshot,
  }
}

// `updater` is registered on the appRouter now (so the panel is type-safe), but its real deps — the
// snapshot/restore/persist adapters bound to the live db + livePath — are injected once at app startup.
// Until then the delegating methods throw, mirroring the license router's `__setLicenseDeps` seam.
let LIVE: UpdaterDeps | null = null
export function __setUpdaterDeps(d: UpdaterDeps): void { LIVE = d } // wired once at app startup
function dep(): UpdaterDeps {
  if (!LIVE) throw new Error('updater deps not wired')
  return LIVE
}

export const appUpdater = createUpdater({
  electronCheck: () => dep().electronCheck(),
  download: (onProgress) => dep().download(onProgress),
  quitAndInstall: () => dep().quitAndInstall(),
  snapshotNow: () => dep().snapshotNow(),
  restoreSnapshot: (path) => dep().restoreSnapshot(path),
  persistPendingSnapshot: (path) => dep().persistPendingSnapshot(path),
})

export const updaterRouter = makeUpdaterRouter(appUpdater)
