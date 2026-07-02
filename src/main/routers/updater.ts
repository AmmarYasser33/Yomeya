import { router, protectedProcedure } from '../trpc/trpc'
import { createUpdater, type UpdaterDeps, type UpdaterStatus } from '../services/updater'

export function makeUpdaterRouter(updater: ReturnType<typeof createUpdater>) {
  return router({
    check: protectedProcedure.mutation(async (): Promise<UpdaterStatus> => updater.check()),
    status: protectedProcedure.query((): UpdaterStatus => updater.getStatus()),
  })
}

export function buildUpdaterDeps(
  snapshotNow: () => Promise<{ path: string }>,
  restoreSnapshot: (path: string) => Promise<void>,
  persistPendingSnapshot: (path: string) => void,
): UpdaterDeps {
  return {
    async electronCheck() {
      const { autoUpdater } = await import('electron-updater')
      autoUpdater.autoDownload = false
      const r = await autoUpdater.checkForUpdates()
      return r?.updateInfo ? { version: r.updateInfo.version } : null
    },
    async download(onProgress) {
      const { autoUpdater } = await import('electron-updater')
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
