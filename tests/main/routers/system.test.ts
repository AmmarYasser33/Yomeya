import { it, expect, vi } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { router } from '../../../src/main/trpc/trpc'
import { buildWhatsappUrl, makeSystemRouter } from '../../../src/main/routers/system'

const db = openDb(':memory:')
runMigrations(db)
seed(db)

function callerWith(openExternal: (url: string) => Promise<void> | void) {
  return router({ system: makeSystemRouter({ openExternal }) }).createCaller({ db, token: null })
}

it('buildWhatsappUrl with no text returns the bare wa.me link', () => {
  expect(buildWhatsappUrl()).toBe('https://wa.me/201069262663')
})

it('buildWhatsappUrl encodes a plain-text prefill', () => {
  expect(buildWhatsappUrl('hi there')).toBe('https://wa.me/201069262663?text=hi%20there')
})

it('buildWhatsappUrl round-trips Arabic text', () => {
  const result = buildWhatsappUrl('محتاج مساعدة')
  const text = new URL(result).searchParams.get('text')
  expect(decodeURIComponent(text ?? '')).toBe('محتاج مساعدة')
})

it('openWhatsapp calls the injected openExternal with the built URL and returns ok', async () => {
  const openExternal = vi.fn()
  const caller = callerWith(openExternal)
  const result = await caller.system.openWhatsapp({ text: 'hello' })
  expect(result).toEqual({ ok: true })
  expect(openExternal).toHaveBeenCalledOnce()
  expect(openExternal).toHaveBeenCalledWith(buildWhatsappUrl('hello'))
})

it('rejects a text longer than 1000 characters', async () => {
  const caller = callerWith(vi.fn())
  await expect(caller.system.openWhatsapp({ text: 'a'.repeat(1001) })).rejects.toThrow()
})
