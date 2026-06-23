// src/main/services/backup/snapshot.ts
import { writeFileSync, readFileSync, renameSync, copyFileSync, existsSync, rmSync } from 'fs'
import { sql } from 'drizzle-orm'
import Database from 'better-sqlite3'
import { now } from '../../lib/time'

export interface BackupManifest {
  schemaVersion: number; lastInvoiceNo: number; invoiceCount: number
  lastCloseDate: string | null; createdAt: number
}

export function takeSnapshot(db: any, destPath: string): { path: string; manifest: BackupManifest } {
  const client: Database.Database = db.$client
  client.pragma('wal_checkpoint(TRUNCATE)')
  client.exec(`VACUUM INTO '${destPath.replace(/'/g, "''")}'`)

  const snap = new Database(destPath, { readonly: true })
  let integrity: unknown
  try { integrity = snap.pragma('integrity_check', { simple: true }) } finally { snap.close() }
  if (integrity !== 'ok') throw new Error('backup.integrityFailed')

  const invCount = (db.get(sql`SELECT COUNT(*) AS c FROM invoices`) as { c: number }).c
  const lastNo = (db.get(sql`SELECT COALESCE(MAX(no), 0) AS n FROM invoices WHERE kind = 'sale'`) as { n: number }).n
  const verRow = db.get(sql`SELECT value FROM app_meta WHERE key = 'schema_version'`) as { value: string } | undefined
  const lastClose = db.get(sql`SELECT business_date AS d FROM day_closes ORDER BY created_at DESC LIMIT 1`) as { d: string } | undefined

  const manifest: BackupManifest = {
    schemaVersion: verRow ? Number(verRow.value) : 0,
    lastInvoiceNo: lastNo, invoiceCount: invCount,
    lastCloseDate: lastClose ? lastClose.d : null, createdAt: now(),
  }
  writeFileSync(`${destPath}.manifest.json`, JSON.stringify(manifest, null, 2), 'utf8')
  return { path: destPath, manifest }
}

export function readManifest(snapshotPath: string): BackupManifest {
  return JSON.parse(readFileSync(`${snapshotPath}.manifest.json`, 'utf8')) as BackupManifest
}

// Destructive swap. The live DB handle MUST already be closed by the caller. We keep the previous
// live file as <livePath>.pre-restore.bak so a bad snapshot can be rolled back.
export async function restoreSnapshot(livePath: string, snapshotPath: string): Promise<void> {
  const bak = `${livePath}.pre-restore.bak`
  if (existsSync(livePath)) {
    if (existsSync(bak)) rmSync(bak, { force: true })
    renameSync(livePath, bak)
  }
  try {
    copyFileSync(snapshotPath, livePath)
    const check = new Database(livePath, { readonly: true })
    let integrity: unknown
    try {
      integrity = check.pragma('integrity_check', { simple: true })
    } finally {
      check.close()
    }
    if (integrity !== 'ok') throw new Error('backup.integrityFailed')
  } catch (err) {
    rmSync(livePath, { force: true })           // drop the bad copy
    if (existsSync(bak)) renameSync(bak, livePath) // roll the original back
    throw err
  }
}
