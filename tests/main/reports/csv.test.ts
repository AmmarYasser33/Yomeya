import { it, expect, beforeEach } from 'vitest'
import { readFileSync, existsSync, readdirSync } from 'fs'
import { tmpdir } from 'os'
import { mkdtempSync } from 'fs'
import { join } from 'path'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture } from '../../fixtures/reports-seed'
import { toCsv, exportReportCsv } from '../../../src/main/reports/csv'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db) })

it('serializes rows to BOM-prefixed CSV with quoted fields', () => {
  const csv = toCsv([{ a: 1, b: 'x,y' }, { a: 2, b: 'z' }])
  expect(csv.charCodeAt(0)).toBe(0xfeff)          // UTF-8 BOM for Excel Arabic
  expect(csv).toContain('"a","b"')
  expect(csv).toContain('"x,y"')                  // comma inside a field stays quoted
})

it('writes a cash-statement CSV for a period and returns the path', () => {
  const dir = mkdtempSync(join(tmpdir(), 'yomeya-csv-'))
  const path = exportReportCsv(db, 'cashStatement', { kind: 'month', month: '2026-06' }, dir)
  expect(path.endsWith('.csv')).toBe(true)
  const body = readFileSync(path, 'utf8')
  expect(body).toContain('expense')
})

it('neutralizes a formula-injection field by prefixing an apostrophe', () => {
  const csv = toCsv([{ note: '=cmd|calc', amount: 100 }])
  expect(csv).toContain(`"'=cmd|calc"`) // leading apostrophe defuses the = formula
  // sanity: a benign field is untouched (no spurious apostrophe)
  expect(toCsv([{ note: 'كهربا' }])).toContain('"كهربا"')
})

it('leaves no stray or zero-byte file when the write fails', () => {
  const dir = mkdtempSync(join(tmpdir(), 'yomeya-csv-'))
  const badDir = join(dir, 'does-not-exist') // never created → writeFileSync into it throws
  expect(() => exportReportCsv(db, 'cashStatement', { kind: 'month', month: '2026-06' }, badDir)).toThrow()
  // the parent stays clean: no .csv and no .tmp staging file left behind
  expect(existsSync(badDir)).toBe(false)
  expect(readdirSync(dir)).toEqual([])
})
