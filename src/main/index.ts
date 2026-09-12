import { app, BrowserWindow, dialog, shell } from 'electron'
import { join } from 'path'
import { readFileSync, statSync, existsSync } from 'fs'
import { networkInterfaces } from 'os'
import { machineIdSync } from 'node-machine-id'
import * as bwipjs from 'bwip-js/node'
import electronLog from 'electron-log'
import { WEB_PREFERENCES, WINDOW_OPTS, applyWindowGuards } from './window'
import { attachTrpcIpc } from './trpc/ipc'
import { bootDatabase } from './boot'
import { createLogger } from './lib/logger'
import { __setLicenseDeps, __setLicenseIoDeps, __setSignedStore } from './services/license'
import { deriveFingerprint } from './services/license/fingerprint'
import { tickLastSeen } from './services/license/trial'
import { makeSafeStorageStore, makeSafeStorageSignedStore } from './services/license/store'
import { VERIFY_KEY_PEM } from './services/license/verify-key'
import { __setUpdaterDeps, buildUpdaterDeps, appUpdater, genPreUpdatePath } from './routers/updater'
import { PENDING_UPDATE_SNAPSHOT_KEY } from './services/updater'
import { __setOnboardingDeps } from './routers/onboarding'
import { __setSystemDeps } from './routers/system'
import { takeSnapshot, restoreSnapshot } from './services/backup/snapshot'
import { __setBackupConfig, backupNow } from './services/backup'
import { __setCloseBackup } from './routers/close'
import { upsertAppMeta } from './db/client'

const log = createLogger('app')

export function createWindow(): BrowserWindow {
  const win = new BrowserWindow({ ...WINDOW_OPTS, webPreferences: WEB_PREFERENCES })
  applyWindowGuards(win)
  win.once('ready-to-show', () => win.show())
  if (process.env.ELECTRON_RENDERER_URL) {
    log.debug('loading renderer from dev server', process.env.ELECTRON_RENDERER_URL)
    win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
  return win
}

app.whenReady().then(async () => {
  log.info('boot start')
  const dbPath = join(app.getPath('userData'), 'yomeya.db')
  const { db, rolledBack } = await bootDatabase(dbPath, join(__dirname, '../../drizzle'))
  if (rolledBack) {
    dialog.showErrorBox(
      'Yomeya — update rolled back',
      'A failed update was rolled back and your data was restored to its state before the update. Please reinstall the previous version to continue.',
    )
    app.quit()
    return
  }

  const userData = app.getPath('userData')

  // ---- Backup ----
  // The engine's defaults only happened to match this machine's layout; point it at the real
  // user-data folder so a packaged install and a --user-data-dir run each keep their own copies.
  // Wiring the close ritual here is what turns backup from a button into something that happens.
  __setBackupConfig({ root: join(userData, 'backups'), livePath: dbPath })
  __setCloseBackup(backupNow)

  // ---- License ----
  const fingerprint = deriveFingerprint({
    machineId: () => { try { return machineIdSync() } catch { return '' } },
    macAddresses: () =>
      Object.values(networkInterfaces())
        .flat()
        .filter((n): n is NonNullable<typeof n> => !!n && !n.internal && !!n.mac && n.mac !== '00:00:00:00:00:00')
        .map((n) => n.mac),
    volumeSerial: () => '',   // inert in v1; machineId is the primary source
  })
  __setLicenseDeps({
    store: makeSafeStorageStore(join(userData, 'license.bin')),
    fingerprint: () => fingerprint,        // deriveFingerprint result is memoized once here
    verifyKeyPem: VERIFY_KEY_PEM,
  })
  __setSignedStore(makeSafeStorageSignedStore(join(userData, 'signed.bin')))
  __setLicenseIoDeps({
    toSvg: (o) => bwipjs.toSVG(o),
    pickLicenseFile: async () => {
      const r = await dialog.showOpenDialog({
        properties: ['openFile'],
        filters: [{ name: 'License', extensions: ['json', 'lic', 'txt'] }],
      })
      if (r.canceled || r.filePaths.length === 0) return null
      const p = r.filePaths[0]
      try {
        // Defense-in-depth: never read a pathologically large file into memory. Anything in the
        // (64 KB, 1 MB] band still gets read so the router surfaces license.malformed; > 1 MB is
        // treated as no selection.
        if (statSync(p).size > 1024 * 1024) return null
        return readFileSync(p, 'utf8')
      } catch { return null }
    },
  })
  tickLastSeen(db, Date.now())

  // ---- Updater (real-update path is external-ops-gated; next-launch rollback-safe migration is wired in boot.ts) ----
  // electron-builder writes app-update.yml only when a publish target is configured. This release
  // ships none, so there is nothing to poll — and polling anyway would reach the network on every
  // boot of an app sold as offline, then report the failure as a warning.
  const hasUpdateFeed = existsSync(join(process.resourcesPath, 'app-update.yml'))
  __setUpdaterDeps(buildUpdaterDeps(
    async () => ({ path: takeSnapshot(db, genPreUpdatePath(userData, Date.now())).path }),
    (p) => restoreSnapshot(dbPath, p),
    (p) => upsertAppMeta(db, PENDING_UPDATE_SNAPSHOT_KEY, p),
    hasUpdateFeed,
  ))
  const stopUpdates = hasUpdateFeed ? appUpdater.startSchedule(6 * 60 * 60 * 1000) : () => {}
  app.on('before-quit', () => stopUpdates())

  // ---- Onboarding ----
  __setOnboardingDeps({
    sticker: { toSvg: (o) => bwipjs.toSVG(o) },
    logs: {
      logFiles: () => { const f = electronLog.transports.file.getFile?.(); return f ? [f.path] : [] },
      readFile: (p) => readFileSync(p, 'utf8'),
      appVersion: () => app.getVersion(),
    },
  })

  // ---- System (external links) ----
  __setSystemDeps({ openExternal: (u) => shell.openExternal(u) })

  attachTrpcIpc()
  createWindow()
  log.info('window created')
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
}).catch((err) => {
  log.error('boot failed', err)
  dialog.showErrorBox('Yomeya failed to start', String(err?.stack ?? err))
  app.quit()
})
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
