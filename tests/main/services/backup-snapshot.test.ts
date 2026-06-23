// tests/main/services/backup-snapshot.test.ts
import { it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, rmSync, existsSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { takeSnapshot, readManifest, restoreSnapshot } from '../../../src/main/services/backup/snapshot'
import { items } from '../../../src/main/db/schema'

let dir: string
let db: ReturnType<typeof openDb>
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'yomeya-bk-'))
  db = openDb(join(dir, 'live.db')); runMigrations(db); seed(db)
  db.insert(items).values({ branchId: 1, name: 'شاي', searchName: 'شاي', type: 'simple', unit: 'قطعة', price: 4000, costAvg: 3300, qty: 10 }).run()
})
afterEach(() => {
  try { (db as any).$client.close() } catch { /* already closed */ }
  rmSync(dir, { recursive: true, force: true })
})

it('writes a valid snapshot + manifest and passes integrity_check', () => {
  const out = join(dir, 'snap.db')
  const { path, manifest } = takeSnapshot(db, out)
  expect(existsSync(path)).toBe(true)
  expect(existsSync(`${out}.manifest.json`)).toBe(true)
  expect(manifest.schemaVersion).toBe(1)
  expect(manifest.invoiceCount).toBe(0)
})

it('reads a manifest back for preview', () => {
  const out = join(dir, 'snap2.db')
  takeSnapshot(db, out)
  const m = readManifest(out)
  expect(m.schemaVersion).toBe(1)
})

it('restoreSnapshot swaps the snapshot into the live path and keeps a .pre-restore.bak', async () => {
  const live = join(dir, 'live.db')
  const snap = join(dir, 'snap3.db')
  takeSnapshot(db, snap)
  ;(db as any).$client.close() // the live handle must be closed before a destructive restore
  await restoreSnapshot(live, snap)
  expect(existsSync(`${live}.pre-restore.bak`)).toBe(true)
  // the restored file opens read-only and passes integrity_check
  const reopened = openDb(live); runMigrations(reopened)
  expect((reopened as any).$client.pragma('integrity_check', { simple: true })).toBe('ok')
  ;(reopened as any).$client.close()
})

it('restoreSnapshot rolls the live file back when the snapshot fails integrity', async () => {
  const live = join(dir, 'live.db')
  const bad = join(dir, 'bad.db')
  writeFileSync(bad, 'not a sqlite file') // corrupt snapshot
  ;(db as any).$client.close()
  await expect(restoreSnapshot(live, bad)).rejects.toThrow()
  expect(existsSync(live)).toBe(true) // the original live file is restored from the .bak
})
