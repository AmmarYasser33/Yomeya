import { it, expect, beforeEach } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { __resetTokens } from '../../../src/main/auth/tokens'
import { __resetAttempts } from '../../../src/main/lib/pin'

// Locking the books is only meaningful once a PIN exists: `unlock` rejects while nothing is stored, so
// a lock offered on a PIN-less shop would strand the owner on a screen no PIN can open. Every surface
// that offers "lock" asks this first.

let db: ReturnType<typeof openDb>
beforeEach(() => {
  db = openDb(':memory:')
  runMigrations(db)
  seed(db)
  __resetTokens()
  __resetAttempts()
})

it('reports no PIN on a fresh shop', async () => {
  const caller = createCaller({ db, token: null })
  expect(await caller.settings.hasPin()).toEqual({ hasPin: false })
})

it('reports a PIN once one is set', async () => {
  const caller = createCaller({ db, token: null })
  await caller.settings.setPin({ pin: '1234' })
  expect(await caller.settings.hasPin()).toEqual({ hasPin: true })
})

it('answers while the books are locked, so the lock screen and rail can ask too', async () => {
  const open = createCaller({ db, token: null })
  await open.settings.setPin({ pin: '1234' })
  // No token: a protected read would reject here, but this one is public by design.
  expect(await createCaller({ db, token: null }).settings.hasPin()).toEqual({ hasPin: true })
})

it('never leaks the PIN or its hash', async () => {
  const caller = createCaller({ db, token: null })
  await caller.settings.setPin({ pin: '1234' })
  const out = await caller.settings.hasPin()
  expect(Object.keys(out)).toEqual(['hasPin'])
  expect(JSON.stringify(out)).not.toContain('1234')
})
