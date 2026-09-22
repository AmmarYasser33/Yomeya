// tests/main/services/backup-destinations.test.ts
import { it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, rmSync, writeFileSync, readdirSync, existsSync, mkdirSync, utimesSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { fanOut, enforceRetention, detectUsb } from '../../../src/main/services/backup/destinations'
import { backupQueue } from '../../../src/main/db/schema'

let dir: string
let db: ReturnType<typeof openDb>
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'yomeya-dest-'))
  db = openDb(join(dir, 'live.db')); runMigrations(db); seed(db)
})
afterEach(() => {
  try { (db as any).$client.close() } catch { /* already closed */ }
  rmSync(dir, { recursive: true, force: true })
})

it('fans out to local + USB and queues nothing', () => {
  const localDir = join(dir, 'local'); const usbDir = join(dir, 'usb')
  const res = fanOut(db, { localDir, usbDir, snapshotName: 'snap.db' })
  expect(existsSync(res.local)).toBe(true)
  expect(res.usb.state).toBe('copied')
  expect(res.usb.state === 'copied' && existsSync(res.usb.path)).toBe(true)
  // The cloud destination is not offered, so a snapshot must not leave an upload row behind — an
  // un-drained queue is what pinned the backup pill to its amber uploading state forever.
  expect(db.select().from(backupQueue).all()).toHaveLength(0)
  expect('queuedDriveId' in res).toBe(false)
})

it('enforces retention by deleting the oldest pairs', () => {
  const d = join(dir, 'keep')
  require('fs').mkdirSync(d, { recursive: true })
  for (let i = 0; i < 5; i++) {
    writeFileSync(join(d, `s${i}.db`), 'x')
    writeFileSync(join(d, `s${i}.db.manifest.json`), '{}')
  }
  enforceRetention(d, 2)
  expect(readdirSync(d).filter((f) => f.endsWith('.db'))).toHaveLength(2)
})

it('detects a USB drive via an injected runner', async () => {
  const fake = () => 'E:\\\n'
  expect(await detectUsb(fake)).toBe('E:\\')
  expect(await detectUsb(() => '')).toBeNull()
  expect(await detectUsb(() => 'E:')).toBe('E:\\')
})

it('maps a bare drive letter to a root path', async () => {
  // Get-Volume's DriveLetter yields just "E" — it must become "E:\\"
  expect(await detectUsb(() => 'E')).toBe('E:\\')
})

it('treats an unprobeable USB port as no stick, so the local copy still happens', async () => {
  // The probe shells out. A machine without PowerShell on PATH must still get its local copy.
  expect(await detectUsb(() => { throw new Error('powershell missing') })).toBeNull()
  expect(await detectUsb(() => Promise.reject(new Error('probe timed out')))).toBeNull()
})

it('with no stick plugged in, the result says the USB copy is absent', () => {
  // "No stick" and "the stick refused the copy" were both reported as null, so neither the close
  // nor the settings panel could tell the owner that every copy sat on the same disk as the books.
  const res = fanOut(db, { localDir: join(dir, 'local'), snapshotName: 'snap.db' })
  expect(existsSync(res.local)).toBe(true)
  expect(res.usb).toEqual({ state: 'absent' })
})

it('a USB leg that fails still leaves the local copy and reports the stick as failed', () => {
  // The local snapshot is written first. A stick pulled mid-copy, or a write-protected volume, used
  // to throw out of fanOut — turning a backup that had already succeeded locally into a reported
  // failure, and (at close time) a red pill over a perfectly good copy.
  const localDir = join(dir, 'local')
  // A FILE where the USB directory should be: mkdirSync then fails, exactly like an unwritable stick.
  const blocked = join(dir, 'blocked')
  writeFileSync(blocked, 'not a directory')
  const res = fanOut(db, { localDir, usbDir: join(blocked, 'Yomeya Backups'), snapshotName: 'snap.db' })
  expect(existsSync(res.local)).toBe(true)
  expect(res.usb).toEqual({ state: 'failed' })
})

// A folder already at its keep-limit whose OLDEST entry cannot be deleted. A directory named like a
// snapshot is the deterministic stand-in for a copy held open by antivirus: rmSync throws on both.
function fullFolderWithStuckOldest(d: string, keep: number): void {
  mkdirSync(d, { recursive: true })
  for (let i = 0; i < keep; i++) writeFileSync(join(d, `s${String(i).padStart(3, '0')}.db`), 'x')
  const stuck = join(d, 'aaa-stuck.db')
  mkdirSync(stuck)
  const old = new Date('2020-01-01T00:00:00Z')
  utimesSync(stuck, old, old)
}

it('a stick whose oldest copy cannot be pruned still reports the copy that landed', () => {
  // Pruning ran inside the same try as the copy, so a locked month-old file turned a copy that had
  // fully landed into «الفلاشة ما خدتش النسخة» — and withheld the stick timestamp.
  const usbDir = join(dir, 'usb')
  fullFolderWithStuckOldest(usbDir, 30)
  const res = fanOut(db, { localDir: join(dir, 'local'), usbDir, snapshotName: 'snap.db' })
  expect(res.usb.state).toBe('copied')
  expect(existsSync(join(usbDir, 'snap.db'))).toBe(true)
  expect(existsSync(join(usbDir, 'snap.db.manifest.json'))).toBe(true)
})

it('a local folder whose oldest copy cannot be pruned still keeps and reports the new copy', () => {
  // The same fault on the local side threw out of fanOut entirely: the close reported no copy at
  // all and the pill went red over a snapshot sitting on disk.
  const localDir = join(dir, 'local')
  fullFolderWithStuckOldest(localDir, 60)
  const res = fanOut(db, { localDir, snapshotName: 'snap.db' })
  expect(existsSync(res.local)).toBe(true)
  expect(res.usb).toEqual({ state: 'absent' })
})
