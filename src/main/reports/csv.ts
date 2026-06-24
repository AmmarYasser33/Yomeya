import { writeFileSync, renameSync, rmSync } from 'fs'
import { join } from 'path'
import type { openDb } from '../db/client'
import type { ReportName, ReportPeriod } from './types'
import { appError } from '../trpc/errors'
import { daySummary, monthlyPnl, topItems, lowStock, debtAging, cashStatement } from './engine'

type Db = ReturnType<typeof openDb>
type Row = Record<string, string | number>

// CSV formula-injection guard: a cell starting with = + - @ (or a tab/CR that Excel may strip to one)
// is prefixed with a leading apostrophe so a spreadsheet treats it as text, never a formula.
function neutralizeInjection(s: string): string {
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
}

function field(v: string | number): string {
  const guarded = neutralizeInjection(String(v))
  return `"${guarded.replace(/"/g, '""')}"`
}

export function toCsv(rows: Row[]): string {
  if (rows.length === 0) return '﻿'
  const headers = Object.keys(rows[0])
  const head = headers.map(field).join(',')
  const body = rows.map((r) => headers.map((h) => field(r[h])).join(',')).join('\r\n')
  return `﻿${head}\r\n${body}`
}

function monthWindow(month: string): { fromMs: number; toMs: number } {
  const [y, m] = month.split('-').map(Number)
  return { fromMs: Date.UTC(y, m - 1, 1), toMs: Date.UTC(y, m, 0, 23, 59, 59, 999) }
}

function periodLabel(period: ReportPeriod): string {
  if (period.kind === 'day') return period.date
  if (period.kind === 'month') return period.month
  return `${period.fromMs}-${period.toMs}`
}

function reportRows(db: Db, report: ReportName, period: ReportPeriod): Row[] {
  switch (report) {
    case 'daySummary': {
      const d = daySummary(db, period.kind === 'day' ? period.date : periodLabel(period))
      return [d as unknown as Row]
    }
    case 'monthlyPnl': {
      const p = monthlyPnl(db, period.kind === 'month' ? period.month : periodLabel(period))
      return [p as unknown as Row]
    }
    case 'topItems':
      return topItems(db, period).bySales as unknown as Row[]
    case 'lowStock':
      return lowStock(db) as unknown as Row[]
    case 'debtAging':
      return debtAging(db, Date.now()) as unknown as Row[]
    case 'cashStatement': {
      const win = period.kind === 'month' ? monthWindow(period.month)
        : period.kind === 'range' ? { fromMs: period.fromMs, toMs: period.toMs }
        : { fromMs: undefined, toMs: undefined }
      return cashStatement(db, win) as unknown as Row[]
    }
  }
}

export function exportReportCsv(db: Db, report: ReportName, period: ReportPeriod, dir: string): string {
  const csv = toCsv(reportRows(db, report, period))
  const path = join(dir, `${report}-${periodLabel(period)}.csv`)
  // Atomic write: stage to a sibling .tmp then rename. A bad dir / write error throws, and we
  // delete the partial staging file so NO stray or zero-byte .csv is ever left behind.
  const tmp = `${path}.tmp`
  try {
    writeFileSync(tmp, csv, 'utf8')
    renameSync(tmp, path)
  } catch (e) {
    try { rmSync(tmp, { force: true }) } catch { /* nothing to clean */ }
    throw appError('INTERNAL', 'reports.exportFailed', { dir, cause: String(e) })
  }
  return path
}
