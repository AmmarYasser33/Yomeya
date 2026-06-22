import type { BrowserWindow } from 'electron'
import { join } from 'path'

export const WEB_PREFERENCES = {
  preload: join(__dirname, '../preload/index.js'),
  contextIsolation: true,
  sandbox: true,
  nodeIntegration: false,
} as const

export function navigationDenied(_url: string): boolean { return true }

export function applyWindowGuards(win: BrowserWindow): void {
  win.webContents.on('will-navigate', (e) => e.preventDefault())
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
}

export const WINDOW_OPTS = { width: 1366, height: 768, minWidth: 1366, minHeight: 768, show: false, autoHideMenuBar: true } as const
