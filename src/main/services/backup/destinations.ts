// src/main/services/backup/destinations.ts
import { copyFileSync, mkdirSync, readdirSync, rmSync, statSync, existsSync } from 'fs'
import { join, basename } from 'path'
import { execFile } from 'child_process'
import { takeSnapshot } from './snapshot'
import { createLogger } from '../../lib/logger'

const log = createLogger('backup')

// Whether the off-device copy happened. "No stick in" and "the stick refused the copy" need
// different words to the owner, and both differ from a copy that landed.
export type UsbOutcome = { state: 'copied'; path: string } | { state: 'absent' } | { state: 'failed' }
export type UsbState = UsbOutcome['state']
export interface FanOutResult { local: string; usb: UsbOutcome }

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

// Pruning is housekeeping and says nothing about whether this copy landed. One old file held open —
// antivirus scanning it is enough for rmSync to throw on Windows — must not report a copy as lost.
function prune(dir: string, keep: number): void {
  try { enforceRetention(dir, keep) } catch (e) { log.warn('backup retention failed', dir, e) }
}

export function fanOut(db: any, opts: { localDir: string; usbDir?: string; snapshotName: string }): FanOutResult {
  mkdirSync(opts.localDir, { recursive: true })
  const localPath = join(opts.localDir, opts.snapshotName)
  takeSnapshot(db, localPath)
  prune(opts.localDir, 60)

  // The local copy has already landed. A stick pulled mid-write, a full or write-protected volume —
  // none of that may turn a successful backup into a reported failure, so the USB leg fails on its
  // own. The caller learns which destinations actually took a copy from the result.
  let usb: UsbOutcome = { state: 'absent' }
  if (opts.usbDir) {
    try {
      mkdirSync(opts.usbDir, { recursive: true })
      const usbPath = join(opts.usbDir, basename(localPath))
      copyFileSync(localPath, usbPath)                     // copy the SNAPSHOT, never the live DB
      copyFileSync(`${localPath}.manifest.json`, `${usbPath}.manifest.json`)
      usb = { state: 'copied', path: usbPath }
    } catch {
      usb = { state: 'failed' }
    }
    if (usb.state === 'copied') prune(opts.usbDir, 30)
  }
  return { local: localPath, usb }
}

// Starting PowerShell costs well over a second on a healthy machine and far more on a tired shop PC.
// Behind a button that was invisible; the close ritual runs it every session, so it is async and
// bounded — past the deadline the owner gets their close and their local copy rather than a spinner.
const USB_PROBE_TIMEOUT_MS = 4000

export async function detectUsb(run?: () => string | Promise<string>): Promise<string | null> {
  const runner = run ?? (() => new Promise<string>((resolve, reject) => {
    execFile(
      'powershell',
      ['-NoProfile', '-Command', '(Get-Volume | Where-Object DriveType -eq Removable | Select-Object -First 1).DriveLetter'],
      { timeout: USB_PROBE_TIMEOUT_MS, windowsHide: true },
      (err, stdout) => (err ? reject(err) : resolve(stdout)),
    )
  }))
  // A stick that cannot be probed is treated as absent. The probe is a convenience; letting it throw
  // would cost the owner the local copy too, which is the one that always has to happen.
  let out: string
  try { out = (await runner()).trim() } catch { return null }
  if (!out) return null
  const m = out.match(/^([A-Za-z])/)
  return m ? `${m[1]}:\\` : null
}
