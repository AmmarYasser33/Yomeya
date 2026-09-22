// tests/main/services/backup-router.test.ts
import { it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, rmSync, existsSync, writeFileSync, mkdirSync, copyFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import * as backup from '../../../src/main/services/backup'
import { backupQueue } from '../../../src/main/db/schema'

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

it('restore refuses a real, valid snapshot located outside the managed backup root', async () => {
  // A genuine, integrity-valid snapshot + manifest, but OUTSIDE the root. Without server-side path
  // validation the swap succeeds (integrity passes), so this proves the path itself is refused
  // BEFORE the live DB is ever closed or overwritten.
  const { local } = await caller.backup.snapshotNow()
  const evilDir = mkdtempSync(join(tmpdir(), 'yomeya-evil-'))
  const evil = join(evilDir, 'evil.db')
  copyFileSync(local, evil)
  copyFileSync(`${local}.manifest.json`, `${evil}.manifest.json`)
  await expect(caller.backup.restore({ path: evil, confirm: true })).rejects.toThrow()
  expect((db as any).$client.open).toBe(true) // live handle never closed
  expect(existsSync(join(dir, 'live.db.pre-restore.bak'))).toBe(false) // no destructive swap
  rmSync(evilDir, { recursive: true, force: true })
})

it('restore rejects a parent-traversal path before touching the live DB', async () => {
  const traversal = join(dir, '..', 'whatever.db')
  await expect(caller.backup.restore({ path: traversal, confirm: true })).rejects.toThrow()
  expect((db as any).$client.open).toBe(true)
  expect(existsSync(join(dir, 'live.db.pre-restore.bak'))).toBe(false)
})

it('restore rejects a managed snapshot whose manifest is missing (clean error, no swap)', async () => {
  mkdirSync(join(dir, 'local'), { recursive: true })
  const orphan = join(dir, 'local', 'orphan.db')
  writeFileSync(orphan, 'db bytes') // no orphan.db.manifest.json alongside it
  await expect(caller.backup.restore({ path: orphan, confirm: true })).rejects.toThrow()
  expect((db as any).$client.open).toBe(true)
  expect(existsSync(join(dir, 'live.db.pre-restore.bak'))).toBe(false)
})

it('an upload row left by an older build never turns the pill amber', async () => {
  // Before the cloud destination was hidden, every snapshot enqueued an upload row that nothing ever
  // drained, and status() counted any row older than the newest snapshot as "behind" — so from the
  // second backup onward the shop-wide pill sat on its amber uploading state permanently.
  db.insert(backupQueue).values({
    snapshotPath: join(dir, 'local', 'stale.db'), dest: 'drive', status: 'pending', attempts: 0, createdAt: 1_000,
  }).run()
  await caller.backup.snapshotNow()
  const st = await caller.backup.status()
  expect(st.pillStatus).toBe('ok')
  expect('pending' in st).toBe(false)
})

it('one unreadable snapshot does not hide the copies that are fine', () => {
  // readManifest is an unguarded JSON.parse of a sidecar file. A close interrupted by the power
  // going out can leave one truncated, and that single file used to take down the status pill, the
  // snapshot list and the restore drill together — hiding every good copy the shop still had.
  const local = join(dir, 'local')
  mkdirSync(local, { recursive: true })
  writeFileSync(join(local, 'torn.db'), 'db bytes')
  writeFileSync(join(local, 'torn.db.manifest.json'), '{ this is not json')
  return caller.backup.snapshotNow().then(async () => {
    const snaps = await caller.backup.listSnapshots()
    expect(snaps).toHaveLength(1)                       // the good one, not the torn one
    expect((await caller.backup.status()).pillStatus).toBe('ok')
    expect((await caller.backup.drill()).manifest.schemaVersion).toBe(1)
  })
})

it('status remembers when a copy last reached a stick, even after it is unplugged', async () => {
  // A stick is usually pulled out and carried home, so the time a copy landed on it has to be
  // recorded when it happens — it cannot be read back off a stick that is not there.
  expect((await caller.backup.status()).lastUsb).toBeNull()
  backup.__setBackupConfig({ detectUsb: async () => join(dir, 'stick') })
  const res = await caller.backup.snapshotNow()
  expect(res.usb.state).toBe('copied')
  backup.__setBackupConfig({ detectUsb: async () => null })
  const st = await caller.backup.status()
  expect(typeof st.lastUsb).toBe('number')
  expect(typeof st.lastUsbTime).toBe('string')
})

it('a copy taken with no stick in leaves the USB stamp alone', async () => {
  const res = await caller.backup.snapshotNow()
  expect(res.usb).toEqual({ state: 'absent' })
  const st = await caller.backup.status()
  expect(st.lastUsb).toBeNull()
  expect(st.lastUsbTime).toBeNull()
  expect(st.pillStatus).toBe('ok') // the pill still judges the local copy only
})

it('the stick time survives restoring a snapshot', async () => {
  // The time was kept in the books, which restore replaces — and no snapshot holds the stamp for its
  // own stick copy, since the stamp is written after the snapshot is taken. Restoring rolled the
  // Settings USB row back, often to «لسه ما اتنسختش على فلاشة», while the stick still held the copy.
  backup.__setBackupConfig({ detectUsb: async () => join(dir, 'stick') })
  const { local } = await caller.backup.snapshotNow()
  const stamped = (await caller.backup.status()).lastUsb
  expect(typeof stamped).toBe('number')
  await caller.backup.restore({ path: local, confirm: true })
  db = openDb(join(dir, 'live.db'))
  caller = createCaller({ db, token: null })
  expect((await caller.backup.status()).lastUsb).toBe(stamped)
})

it('a stick that refused the copy records no stick time', async () => {
  writeFileSync(join(dir, 'blocked'), 'not a directory')
  backup.__setBackupConfig({ detectUsb: async () => join(dir, 'blocked') })
  const res = await caller.backup.snapshotNow()
  expect(res.usb).toEqual({ state: 'failed' })
  expect((await caller.backup.status()).lastUsb).toBeNull()
})
