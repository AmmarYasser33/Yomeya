import { it, expect } from 'vitest'
import { bootDatabase } from '../../src/main/boot'
import { createContext } from '../../src/main/trpc/context'
import { createCaller } from '../../src/main/trpc/router'

it('wires a migrated+seeded db into createContext and serves a procedure end-to-end', async () => {
  const { rolledBack } = await bootDatabase(':memory:')
  expect(rolledBack).toBe(false)

  const ctx = await createContext({ event: {} as never })
  expect(ctx.db).not.toBeNull()

  const caller = createCaller(ctx)
  const shop = await caller.settings.getShop()
  expect(shop).toEqual({ name: '' })
})
