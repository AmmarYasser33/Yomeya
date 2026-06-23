// tests/main/services/backup-router.test.ts
import { it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, rmSync, existsSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import * as backup from '../../../src/main/services/backup'

let dir: string
let db: ReturnType<typeof openDb>
let caller: ReturnType<typeof createCaller>
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'yomeya-bkr-'))
  db = openDb(join(dir, 'live.db')); runMigrations(db); seed(db); caller = createCaller({ db, token: null })
  // point the service's backup root + live DB path + USB detection at the temp dir, no hardware
  backup.__setBackupConfig({ root: dir, livePath: join(dir, 'live.db'), detectUsb: async () => null })
})
afterEach(() => {
  try { (db as any).$client.close() } catch { /* already closed by restore test */ }
  rmSync(dir, { recursive: true, force: true })
})

it('snapshotNow then listSnapshots and a healthy status', async () => {
  await caller.backup.snapshotNow()
  const snaps = await caller.backup.listSnapshots()
  expect(snaps.length).toBe(1)
  const st = await caller.backup.status()
  expect(st.pillStatus).toBe('ok')
  expect(st.lastOk).not.toBeNull()
})

it('drill opens the latest snapshot read-only and returns its manifest', async () => {
  await caller.backup.snapshotNow()
  const { manifest } = await caller.backup.drill()
  expect(manifest.schemaVersion).toBe(1)
})

it('status is stale with no snapshots yet', async () => {
  const st = await caller.backup.status()
  expect(st.pillStatus).toBe('stale')
})

it('restore previews a manifest, then the confirmed restore swaps the live file', async () => {
  const { local } = await caller.backup.snapshotNow()
  const preview = await caller.backup.restore({ path: local })
  expect('previewed' in preview && (preview as { previewed: { schemaVersion: number } }).previewed.schemaVersion).toBe(1)
  // confirmed restore closes the live handle and performs the destructive swap via restoreSnapshot
  const done = await caller.backup.restore({ path: local, confirm: true })
  expect('restored' in done && done.restored).toBe(true)
  expect(existsSync(join(dir, 'live.db.pre-restore.bak'))).toBe(true)
})
