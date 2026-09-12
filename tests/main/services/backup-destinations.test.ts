// tests/main/services/backup-destinations.test.ts
import { it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, rmSync, writeFileSync, readdirSync, existsSync } from 'fs'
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
  expect(res.usb && existsSync(res.usb)).toBe(true)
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
