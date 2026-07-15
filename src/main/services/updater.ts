import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
// runMigrations is NOT imported here — it is injected as the default `migrate` at the wiring site
// (src/main/trpc/router.ts), keeping this service pure and the rollback path test-injectable.

// single source for the app_meta key holding the pre-update snapshot path; read side (boot.ts) and
// write side (index.ts wiring) both import this so the two can never drift apart.
export const PENDING_UPDATE_SNAPSHOT_KEY = 'pending_update_snapshot'

export type UpdaterStatus = {
  state: 'idle' | 'checking' | 'available' | 'downloading' | 'downloaded' | 'error'
  version?: string
  progress?: number
  error?: string
}

export type UpdaterDeps = {
  electronCheck: () => Promise<{ version: string } | null>
  download: (onProgress: (pct: number) => void) => Promise<void>
  quitAndInstall: () => void
  snapshotNow: () => Promise<{ path: string }>
  restoreSnapshot: (path: string) => Promise<void>
  // persists the pre-update snapshot path (app_meta.pending_update_snapshot) so the NEXT launch,
  // after this process has exited, knows what to roll back to. Bound to upsertAppMeta at wiring.
  persistPendingSnapshot: (path: string) => void
}

export function createUpdater(deps: UpdaterDeps) {
  let status: UpdaterStatus = { state: 'idle' }

  async function check(): Promise<UpdaterStatus> {
    status = { state: 'checking' }
    try {
      const found = await deps.electronCheck()
      status = found ? { state: 'available', version: found.version } : { state: 'idle' }
    } catch (e: any) {
      status = { state: 'error', error: String(e?.message ?? e) }
    }
    return status
  }

  async function downloadUpdate(): Promise<UpdaterStatus> {
    if (status.state !== 'available') return status
    const version = status.version
    status = { state: 'downloading', version, progress: 0 }
    try {
      await deps.download((pct) => { status = { state: 'downloading', version, progress: pct } })
      status = { state: 'downloaded', version, progress: 100 }
    } catch (e: any) {
      status = { state: 'error', version, error: String(e?.message ?? e) }
    }
    return status
  }

  async function installNow(): Promise<{ ok: boolean }> {
    // pre-install snapshot is mandatory: if it fails, the update is postponed
    let snapshotPath: string
    try {
      snapshotPath = (await deps.snapshotNow()).path
    } catch {
      return { ok: false }
    }
    // persist BEFORE quitting: the migration runs on the next launch, after this process is gone,
    // so the rollback path must survive the restart (app_meta.pending_update_snapshot).
    deps.persistPendingSnapshot(snapshotPath)
    deps.quitAndInstall()
    return { ok: true }
  }

  function startSchedule(intervalMs: number): () => void {
    const id = setInterval(() => { void check() }, intervalMs)
    void check()
    return () => clearInterval(id)
  }

  return { getStatus: () => status, check, downloadUpdate, installNow, startSchedule }
}

export async function bootMigrate(
  db: BetterSQLite3Database<any>,
  deps: {
    getPending: () => string | null
    migrate: (db: BetterSQLite3Database<any>) => void
    restoreSnapshot: (snapshotPath: string) => Promise<void>
    clearPending: () => void
  },
): Promise<{ rolledBack: boolean }> {
  let pending: string | null = null
  // fresh install: app_meta doesn't exist until migrations run, so a read here THROWS — treat as no-pending
  try { pending = deps.getPending() } catch { pending = null }
  if (!pending) { deps.migrate(db); return { rolledBack: false } }
  const r = await runPostUpdateMigration(db, pending, { migrate: deps.migrate, restoreSnapshot: deps.restoreSnapshot })
  if (r.ok) { deps.clearPending(); return { rolledBack: false } }   // migrate ok → clear the flag
  return { rolledBack: true }                                       // migrate threw → snapshot was restored
}

export async function runPostUpdateMigration(
  db: BetterSQLite3Database<any>,
  snapshotPath: string,
  deps: { restoreSnapshot: (path: string) => Promise<void>; migrate: (db: BetterSQLite3Database<any>) => void },
): Promise<{ ok: boolean; rolledBack: boolean }> {
  try {
    // Do NOT wrap in db.transaction(): the real `migrate` (drizzle's migrate()) already opens its OWN
    // per-file transaction, and better-sqlite3 forbids a nested BEGIN — wrapping would throw even on a
    // GOOD migration. The rollback guarantee here is the file-level snapshot restore below, not a SQL txn.
    deps.migrate(db)
    return { ok: true, rolledBack: false }
  } catch {
    // restore the pre-update snapshot; if recovery ITSELF throws, let it surface (do not swallow)
    await deps.restoreSnapshot(snapshotPath)
    return { ok: false, rolledBack: true }
  }
}
