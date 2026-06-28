// @vitest-environment jsdom
import { it, expect, vi } from 'vitest'
import { getQueryKey } from '@trpc/react-query'
import { queryClient, invalidateMoney } from '../../../src/renderer/lib/queryClient'
import { trpc } from '../../../src/renderer/lib/trpc'

it('invalidateMoney invalidates the always-mounted drawer balance and the movements ledger', () => {
  const spy = vi.spyOn(queryClient, 'invalidateQueries').mockReturnValue(Promise.resolve())
  invalidateMoney()
  const keys = spy.mock.calls.map((c) => c[0]?.queryKey)
  expect(keys).toContainEqual(getQueryKey(trpc.cash.drawerBalance))
  expect(keys).toContainEqual(getQueryKey(trpc.cash.listMovements))
  spy.mockRestore()
})
