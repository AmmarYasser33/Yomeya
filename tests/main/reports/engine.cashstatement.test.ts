import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture } from '../../fixtures/reports-seed'
import { cashStatement } from '../../../src/main/reports/engine'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db) })

it('returns all movements chronologically with signed direction', () => {
  const rows = cashStatement(db, {})
  expect(rows.length).toBe(6)
  expect(rows[0].createdAt).toBeLessThanOrEqual(rows[rows.length - 1].createdAt)
  const expense = rows.find((r) => r.type === 'expense')!
  expect(expense.signed).toBe(-9300) // outflow is negative
  const opening = rows.find((r) => r.type === 'opening_deposit')!
  expect(opening.signed).toBe(50000) // inflow is positive
})

it('filters by type', () => {
  const rows = cashStatement(db, { type: 'expense' })
  expect(rows).toHaveLength(1)
  expect(rows[0].type).toBe('expense')
})

it('filters by window', () => {
  const rows = cashStatement(db, { fromMs: Date.UTC(2026, 5, 1), toMs: Date.UTC(2026, 5, 30) })
  // June movements: return_refund, expense, owner_draw = 3.
  expect(rows).toHaveLength(3)
})
