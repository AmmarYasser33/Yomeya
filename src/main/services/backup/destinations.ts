// src/main/services/backup/destinations.ts
import { copyFileSync, mkdirSync, readdirSync, rmSync, statSync, existsSync } from 'fs'
import { join, basename } from 'path'
import { execSync } from 'child_process'
import { takeSnapshot } from './snapshot'
import { backupQueue } from '../../db/schema'
import { now } from '../../lib/time'

export interface FanOutResult { local: string; usb: string | null; queuedDriveId: number }

export function enforceRetention(dir: string, keep: number): void {
  if (!existsSync(dir)) return
  const dbs = readdirSync(dir).filter((f) => f.endsWith('.db'))
    .map((f) => ({ f, t: statSync(join(dir, f)).mtimeMs })).sort((a, b) => a.t - b.t)
  const drop = dbs.slice(0, Math.max(0, dbs.length - keep))
  for (const { f } of drop) {
    rmSync(join(dir, f), { force: true })
    rmSync(join(dir, `${f}.manifest.json`), { force: true })
  }
}

export function fanOut(db: any, opts: { localDir: string; usbDir?: string; snapshotName: string }): FanOutResult {
  mkdirSync(opts.localDir, { recursive: true })
  const localPath = join(opts.localDir, opts.snapshotName)
  takeSnapshot(db, localPath)
  enforceRetention(opts.localDir, 60)

  let usb: string | null = null
  if (opts.usbDir) {
    mkdirSync(opts.usbDir, { recursive: true })
    const usbPath = join(opts.usbDir, basename(localPath))
    copyFileSync(localPath, usbPath)                       // copy the SNAPSHOT, never the live DB
    copyFileSync(`${localPath}.manifest.json`, `${usbPath}.manifest.json`)
    enforceRetention(opts.usbDir, 30)
    usb = usbPath
  }

  const row = db.insert(backupQueue).values({
    snapshotPath: localPath, dest: 'drive', status: 'pending', attempts: 0, createdAt: now(),
  }).returning({ id: backupQueue.id }).get()

  return { local: localPath, usb, queuedDriveId: row.id }
}

export async function detectUsb(run?: () => string): Promise<string | null> {
  const runner = run ?? (() =>
    execSync('powershell -NoProfile -Command "(Get-Volume | Where-Object DriveType -eq Removable | Select-Object -First 1).DriveLetter"').toString())
  const out = runner().trim()
  if (!out) return null
  return out.endsWith('\\') ? out : (out.length === 1 ? `${out}:\\` : out)
}
