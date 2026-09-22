// src/main/services/backup/index.ts  (router + config seam; see snapshot.ts/destinations.ts for the engine)
import { z } from 'zod'
import { join, resolve, relative, isAbsolute } from 'path'
import { readdirSync, existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs'
import { router, protectedProcedure } from '../../trpc/trpc'
import { appError } from '../../trpc/errors'
import { readManifest, restoreSnapshot, type BackupManifest } from './snapshot'
import { fanOut, detectUsb as defaultDetectUsb, type FanOutResult } from './destinations'
import type { Ctx } from '../../trpc/context'
import { now, formatDateTime } from '../../lib/time'

let CONFIG: { root: string; livePath: string; detectUsb: () => Promise<string | null> } = {
  root: join(process.env.APPDATA ?? process.cwd(), 'Yomeya', 'backups'),
  livePath: join(process.env.APPDATA ?? process.cwd(), 'Yomeya', 'yomeya.db'),
  detectUsb: () => defaultDetectUsb(),
}
export function __setBackupConfig(c: Partial<typeof CONFIG>): void { CONFIG = { ...CONFIG, ...c } }

// Milliseconds are load-bearing: the snapshot refuses to overwrite an existing file, so two copies
// inside one second collide and the second is lost — two closes in a row, or a close landing on the
// same second as the button.
function snapshotName(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const stamp = `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}${String(d.getMilliseconds()).padStart(3, '0')}`
  return `yomeya_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${stamp}.db`
}
// Restore overwrites the live DB, so the snapshot path must be one we manage. The IPC input is a
// free string, so resolve it and require it to sit INSIDE CONFIG.root with a manifest beside it.
// This refuses `..` traversal, sibling directories, and arbitrary absolute paths even if a renderer
// bug or devtools call hands us a crafted DB — validated before the live handle is ever closed.
function assertManagedSnapshot(p: string): void {
  const root = resolve(CONFIG.root)
  const target = resolve(p)
  const rel = relative(root, target)
  if (rel === '' || rel.startsWith('..') || isAbsolute(rel)) throw appError('VALIDATION', 'backup.restorePathInvalid')
  if (!existsSync(target)) throw appError('NOT_FOUND', 'backup.snapshotMissing')
  if (!existsSync(`${target}.manifest.json`)) throw appError('NOT_FOUND', 'backup.manifestMissing')
}

function listLocal(): { path: string; manifest: BackupManifest }[] {
  const dir = join(CONFIG.root, 'local')
  if (!existsSync(dir)) return []
  const found: { path: string; manifest: BackupManifest }[] = []
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.db'))) {
    // A sidecar that is missing or half-written — the power going out mid-close is the case this
    // shop is most likely to meet — must cost that one copy, not the whole panel. This list backs
    // the status pill, the snapshot list and the restore drill, so a throw here would leave the
    // owner unable to see or restore any of the copies that are perfectly good.
    try { found.push({ path: join(dir, f), manifest: readManifest(join(dir, f)) }) } catch { /* unreadable */ }
  }
  return found.sort((a, b) => b.manifest.createdAt - a.manifest.createdAt)
}

// When a copy last landed on a stick. A stick is usually carried off, so this can only be known by
// writing it down as it happens. It lives beside the backups, not in the books: restore swaps the
// database, and no snapshot holds the stamp for its own copy — yet the stick still holds what it holds.
const usbStampPath = (): string => join(CONFIG.root, 'last-usb-copy')

function recordUsbCopy(at: number): void {
  try {
    mkdirSync(CONFIG.root, { recursive: true })
    writeFileSync(usbStampPath(), String(at))
  } catch { /* a lost stamp only under-reports; it must never cost the copy */ }
}

function lastUsbCopy(): number | null {
  try {
    const at = Number(readFileSync(usbStampPath(), 'utf8').trim())
    return Number.isFinite(at) && at > 0 ? at : null
  } catch {
    return null
  }
}

// One copy to every destination the shop actually has: the local folder, plus a USB stick when one
// is in. Exported so the close ritual takes exactly the copy the settings button takes.
export async function backupNow(db: Ctx['db']): Promise<FanOutResult> {
  const usbRoot = await CONFIG.detectUsb()
  const res = fanOut(db, {
    localDir: join(CONFIG.root, 'local'),
    usbDir: usbRoot ? join(usbRoot, 'Yomeya Backups') : undefined,
    snapshotName: snapshotName(),
  })
  if (res.usb.state === 'copied') recordUsbCopy(now())
  return res
}


export const backupRouter = router({
  status: protectedProcedure.query(() => {
    const snaps = listLocal()
    const last = snaps[0]?.manifest.createdAt ?? null
    // Both destinations are local, so a copy is either recent enough to be calm or old enough to
    // nudge — there is no in-flight state to report while no off-device upload is offered. The pill
    // judges the local copy alone; the stick's history is reported beside it, not folded into it.
    const fresh = last !== null && now() - last < 26 * 3600 * 1000
    const pillStatus: 'ok' | 'stale' = fresh ? 'ok' : 'stale'
    const lastUsb = lastUsbCopy()
    return {
      lastOk: last,
      pillStatus,
      lastTime: last ? formatDateTime(last) : null,
      lastUsb,
      lastUsbTime: lastUsb !== null ? formatDateTime(lastUsb) : null,
    }
  }),

  snapshotNow: protectedProcedure.mutation(({ ctx }) => backupNow(ctx.db)),

  listSnapshots: protectedProcedure.query(() => listLocal()),

  restore: protectedProcedure.input(z.object({ path: z.string(), confirm: z.boolean().optional() }))
    .mutation(async ({ ctx, input }) => {
      assertManagedSnapshot(input.path)
      const manifest = readManifest(input.path)
      if (!input.confirm) return { previewed: manifest } // preview step
      // confirmed: close the live handle, then perform the destructive swap via the engine.
      ;(ctx.db as any).$client.close()
      await restoreSnapshot(CONFIG.livePath, input.path)
      return { restored: true as const }
    }),

  drill: protectedProcedure.mutation(() => {
    const latest = listLocal()[0]
    if (!latest) throw appError('NOT_FOUND', 'backup.noSnapshots')
    return { manifest: readManifest(latest.path) }
  }),
})
