// tests/main/routers/reports.test.ts
import { it, expect, beforeEach } from 'vitest'
import { tmpdir } from 'os'
import { mkdtempSync } from 'fs'
import { join } from 'path'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture } from '../../fixtures/reports-seed'
import { createCaller } from '../../../src/main/trpc/router'
import { __resetTokens } from '../../../src/main/auth/tokens'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db); __resetTokens() })

it('daySummary returns the day figures (open until a PIN is set)', async () => {
  const caller = createCaller({ db, token: null })
  const s = await caller.reports.daySummary({ date: '2026-06-18' })
  expect(s.sales).toBe(7500) // sale#3 15000 − return#4 2500 − return#5 5000
  expect(s.expenses).toBe(9300)
})

it('monthlyPnl computes the ladder', async () => {
  const caller = createCaller({ db, token: null })
  const p = await caller.reports.monthlyPnl({ month: '2026-05' })
  expect(p.grossProfit).toBe(16000)
  expect(p.netProfit).toBe(16000)
})

it('lowStock and debtAging return arrays', async () => {
  const caller = createCaller({ db, token: null })
  expect(Array.isArray(await caller.reports.lowStock())).toBe(true)
  const aging = await caller.reports.debtAging()
  expect(aging[0].customerId).toBe(1)
})

it('rejects when a PIN is configured and no token is presented', async () => {
  const open = createCaller({ db, token: null })
  await open.settings.setPin({ pin: '1234' })
  await expect(createCaller({ db, token: null }).reports.daySummary({})).rejects.toThrow()
})

it('exportCsv writes a file and returns its path', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'yomeya-rpt-'))
  const caller = createCaller({ db, token: null })
  const { path } = await caller.reports.exportCsv({ report: 'cashStatement', period: { kind: 'month', month: '2026-06' }, dir })
  expect(path.endsWith('.csv')).toBe(true)
})
