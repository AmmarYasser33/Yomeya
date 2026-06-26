import { app, BrowserWindow } from 'electron'
import { join } from 'path'
import { WEB_PREFERENCES, WINDOW_OPTS, applyWindowGuards } from './window'
import { attachTrpcIpc } from './trpc/ipc'
import { bootDatabase } from './boot'
import { createLogger } from './lib/logger'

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

app.whenReady().then(() => {
  log.info('boot start')
  bootDatabase(join(app.getPath('userData'), 'yomeya.db'))
  attachTrpcIpc()
  createWindow()
  log.info('window created')
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
}).catch((err) => {
  log.error('boot failed', err)
})
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
