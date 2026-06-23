import { app, BrowserWindow } from 'electron'
import { join } from 'path'
import { createIPCHandler } from 'electron-trpc/main'
import { WEB_PREFERENCES, WINDOW_OPTS, applyWindowGuards } from './window'
import { appRouter } from './trpc/router'
import { createContext } from './trpc/context'
import { bootDatabase } from './boot'

export function createWindow(): BrowserWindow {
  const win = new BrowserWindow({ ...WINDOW_OPTS, webPreferences: WEB_PREFERENCES })
  applyWindowGuards(win)
  createIPCHandler({ router: appRouter, windows: [win], createContext })
  win.once('ready-to-show', () => win.show())
  if (process.env.ELECTRON_RENDERER_URL) win.loadURL(process.env.ELECTRON_RENDERER_URL)
  else win.loadFile(join(__dirname, '../renderer/index.html'))
  return win
}

app.whenReady().then(() => {
  bootDatabase(join(app.getPath('userData'), 'yomeya.db'))
  createWindow()
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow() })
})
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
