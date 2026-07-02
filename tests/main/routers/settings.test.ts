import { it, expect, beforeEach } from 'vitest'
import { eq } from 'drizzle-orm'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { settings } from '../../../src/main/db/schema'
import { createCaller } from '../../../src/main/trpc/router'
import { createContext } from '../../../src/main/trpc/context'
import { setDb } from '../../../src/main/trpc/context'
import { __resetTokens, getActiveToken, validateToken } from '../../../src/main/auth/tokens'
import { __resetAttempts } from '../../../src/main/lib/pin'

let db: ReturnType<typeof openDb>
beforeEach(() => {
  db = openDb(':memory:')
  runMigrations(db)
  seed(db)
  __resetTokens()
  __resetAttempts()
})

it('allows protected calls when no PIN is configured (optional PIN)', async () => {
  const caller = createCaller({ db, token: null })
  await caller.settings.setShop({ name: 'محل الحاج سامي' })
  expect((await caller.settings.getShop()).name).toBe('محل الحاج سامي')
})

it('sets the first PIN without a token, then locks the books', async () => {
  const open = createCaller({ db, token: null })
  await open.settings.setPin({ pin: '1234' }) // first set: allowed (no PIN yet)
  await expect(open.settings.setShop({ name: 'x' })).rejects.toThrow() // now locked
  const { token } = await open.settings.unlock({ pin: '1234' })
  await createCaller({ db, token }).settings.setShop({ name: 'محل الحاج سامي' })
  expect((await createCaller({ db, token }).settings.getShop()).name).toBe('محل الحاج سامي')
})

it('rejects unlock with the wrong PIN once configured', async () => {
  await createCaller({ db, token: null }).settings.setPin({ pin: '1234' })
  await expect(createCaller({ db, token: null }).settings.unlock({ pin: '0000' })).rejects.toThrow()
})

it('lock revokes the active session so protected calls re-lock immediately', async () => {
  setDb(db)
  const open = createCaller({ db, token: null })
  await open.settings.setPin({ pin: '1234' })
  const { token } = await open.settings.unlock({ pin: '1234' })
  // Unlocked: a protected call through the active session succeeds.
  await createCaller({ db, token: getActiveToken() }).settings.setShop({ name: 'محل الحاج سامي' })
  // Lock: the active session is revoked, not merely hidden in the renderer.
  await createCaller({ db, token: null }).settings.lock()
  expect(getActiveToken()).toBeNull()
  expect(validateToken(token)).toBe(false) // fully revoked, not just de-pointed
  // The token createContext now hands a protected procedure is null → LOCKED.
  await expect(
    createCaller({ db, token: getActiveToken() }).settings.setShop({ name: 'x' }),
  ).rejects.toThrow()
})

it('unlock sets the main-side active session that createContext reads', async () => {
  setDb(db)
  expect(getActiveToken()).toBeNull()
  const open = createCaller({ db, token: null })
  await open.settings.setPin({ pin: '1234' })
  const { token } = await open.settings.unlock({ pin: '1234' })
  expect(getActiveToken()).toBe(token)
  const ctx = await createContext({ event: {} as never })
  expect(ctx.token).toBe(token)
  __resetTokens()
  expect(getActiveToken()).toBeNull()
})

it('getPrinter returns defaults on a fresh seeded DB', async () => {
  const caller = createCaller({ db, token: null })
  expect(await caller.settings.getPrinter()).toEqual({ widthMm: 80, drawerKick: false })
})

it('setPrinter then getPrinter round-trips the saved config', async () => {
  const caller = createCaller({ db, token: null })
  await caller.settings.setPrinter({ printerName: 'X', widthMm: 58, drawerKick: true })
  expect(await caller.settings.getPrinter()).toEqual({
    printerName: 'X',
    widthMm: 58,
    drawerKick: true,
    netAddress: undefined,
  })
})

it('persists printer settings under keys the print path reads', async () => {
  const caller = createCaller({ db, token: null })
  await caller.settings.setPrinter({ printerName: 'X', widthMm: 58, drawerKick: true, netAddress: '192.168.1.5' })
  const row = db.select().from(settings).where(eq(settings.key, 'printer')).get()
  if (!row || row.value === null) throw new Error('expected a printer settings row')
  const parsed = JSON.parse(row.value)
  expect(parsed).toMatchObject({ printerName: 'X', widthMm: 58, drawerKick: true, netAddress: '192.168.1.5' })
})
