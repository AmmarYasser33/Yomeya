import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { seedReportsFixture, FIXTURE } from '../../fixtures/reports-seed'
import { debtAging } from '../../../src/main/reports/engine'

let db: ReturnType<typeof openDb>
beforeEach(() => { db = openDb(':memory:'); runMigrations(db); seed(db); seedReportsFixture(db) })

it('ages customer debt FIFO-oldest, oldest first', () => {
  const rows = debtAging(db, FIXTURE.todayMs)
  // customer 1 owes from MAY_05 (old), customer 2 from JUN_18 (recent). Oldest first.
  expect(rows[0].customerId).toBe(1)
  expect(rows[0].ageDays).toBeGreaterThan(30)
  expect(rows[1].customerId).toBe(2)
  expect(rows[1].ageDays).toBe(0)
})

it('nets a partial credit return so aging agrees with the balance invariant', () => {
  // customer 2 has sale#3 on_credit 15000 + the partial credit return#5 on_credit −5000 → 10000 open.
  // The negative on_credit is fed to reconstructAging as a negative charge (same as the invariant),
  // so the surfaced balance equals the cached customers.balance (10000) and the row still ages from
  // the open charge.
  const rows = debtAging(db, FIXTURE.todayMs)
  const c2 = rows.find((r) => r.customerId === 2)!
  expect(c2.balance).toBe(10000)
  expect(c2.oldestUnpaidMs).not.toBeNull()
})

it('allocates a payment to the oldest charge first so age reflects the remaining one', () => {
  // give customer 2 an older charge (10 days) of 5000 and a newer (0 days) of 10000,
  // plus a 5000 payment → oldest fully covered, oldest-unpaid becomes the newer charge (age 0).
  const tenDaysAgo = FIXTURE.todayMs - 10 * 86_400_000
  const raw = (db as any).$client
  raw.exec(`INSERT INTO invoices (branch_id,no,kind,customer_id,subtotal,total,paid_cash,on_credit,created_at)
           VALUES (1,9,'sale',2,5000,5000,0,5000,${tenDaysAgo})`)
  raw.exec(`UPDATE customers SET balance = balance + 5000 WHERE id = 2`)
  raw.exec(`INSERT INTO cash_movements (branch_id,type,amount,ref_kind,ref_id,created_at)
           VALUES (1,'customer_payment',5000,'customer',2,${FIXTURE.todayMs})`)
  raw.exec(`UPDATE customers SET balance = balance - 5000 WHERE id = 2`)
  const rows = debtAging(db, FIXTURE.todayMs)
  const c2 = rows.find((r) => r.customerId === 2)!
  expect(c2.ageDays).toBe(0) // the 10-day charge was paid off FIFO; only the same-day charge remains
})
