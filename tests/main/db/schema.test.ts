import Database from 'better-sqlite3'
import { it, expect, beforeEach } from 'vitest'
import { readFileSync, readdirSync } from 'fs'

function freshDb() {
  const db = new Database(':memory:')
  for (const f of readdirSync('drizzle').filter((f) => f.endsWith('.sql')).sort())
    db.exec(readFileSync(`drizzle/${f}`, 'utf8'))
  return db
}
let db: Database.Database
beforeEach(() => { db = freshDb(); db.exec(`INSERT INTO branches (id,name,is_default) VALUES (1,'المحل',1)`) })

it('rejects an invoice where paid_cash + on_credit != total', () => {
  expect(() => db.prepare(`INSERT INTO invoices (branch_id,no,kind,subtotal,total,paid_cash,on_credit,created_at) VALUES (1,1,'sale',1000,1000,300,300,0)`).run()).toThrow()
})
it('rejects a sale invoice with a negative total', () => {
  expect(() => db.prepare(`INSERT INTO invoices (branch_id,no,kind,subtotal,total,paid_cash,on_credit,created_at) VALUES (1,2,'sale',-100,-100,-100,0,0)`).run()).toThrow()
})
it('requires a note on a reversing cash movement', () => {
  expect(() => db.prepare(`INSERT INTO cash_movements (branch_id,type,amount,reverses_movement_id,created_at) VALUES (1,'expense',-500,1,0)`).run()).toThrow()
})
it('lets sale #1 and return #1 coexist (per-kind counters)', () => {
  db.prepare(`INSERT INTO invoices (branch_id,no,kind,subtotal,total,paid_cash,on_credit,created_at) VALUES (1,1,'sale',1000,1000,1000,0,0)`).run()
  expect(() => db.prepare(`INSERT INTO invoices (branch_id,no,kind,subtotal,total,paid_cash,on_credit,created_at) VALUES (1,1,'return',-1000,-1000,-1000,0,0)`).run()).not.toThrow()
})
it('rejects a return invoice with positive paid_cash', () => {
  expect(() => db.prepare(`INSERT INTO invoices (branch_id,no,kind,subtotal,total,paid_cash,on_credit,created_at) VALUES (1,2,'return',-1000,-1000,1000,0,0)`).run()).toThrow()
})
it('rejects a purchase line with neither item nor variant', () => {
  db.prepare(`INSERT INTO suppliers (id,name,balance) VALUES (1,'مورد',0)`).run()
  db.prepare(`INSERT INTO purchases (id,branch_id,no,supplier_id,total,paid_cash,on_credit,created_at) VALUES (1,1,1,1,1000,1000,0,0)`).run()
  expect(() => db.prepare(`INSERT INTO purchase_lines (purchase_id,qty,unit_cost,total) VALUES (1,1,1000,1000)`).run()).toThrow()
})
it('allows a negative close_adjustment with no reversal ref (shortage close)', () => {
  expect(() => db.prepare(`INSERT INTO cash_movements (branch_id,type,amount,created_at) VALUES (1,'close_adjustment',-500,0)`).run()).not.toThrow()
})
it('allows more than one day_close per (branch, business_date) — sessions, not one-per-day', () => {
  db.prepare(`INSERT INTO day_closes (branch_id,business_date,opening,expected,counted,diff,created_at) VALUES (1,'2026-06-21',0,0,0,0,1)`).run()
  expect(() => db.prepare(`INSERT INTO day_closes (branch_id,business_date,opening,expected,counted,diff,created_at) VALUES (1,'2026-06-21',0,0,0,0,2)`).run()).not.toThrow()
  expect((db.prepare(`SELECT COUNT(*) AS n FROM day_closes WHERE branch_id=1 AND business_date='2026-06-21'`).get() as { n: number }).n).toBe(2)
})
