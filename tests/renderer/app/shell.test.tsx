// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

// The TopBar fetches the drawer balance + backup status via the provider hooks; stub them so the
// shell renders without a real tRPC Provider. makeTrpcClient throws (no bridge) — Shell catches it.
vi.mock('../../../src/renderer/lib/trpc', async (orig) => {
  const actual = (await orig()) as Record<string, unknown>
  return {
    ...actual,
    makeTrpcClient: () => { throw new Error('no bridge in jsdom') },
    trpc: {
      cash: { drawerBalance: { useQuery: () => ({ data: undefined }) } },
      backup: { status: { useQuery: () => ({ data: undefined }) } },
    },
  }
})

import { Shell, ROUTES } from '../../../src/renderer/app/Shell'
import { useAppStore } from '../../../src/renderer/stores/root'
import { NAV_ITEMS } from '../../../src/renderer/app/nav'

it('renders an RTL shell with the sale nav label', () => {
  useAppStore.getState().setRoute('sale')
  const { container } = render(<Shell />)
  expect(container.querySelector('[dir="rtl"]')).not.toBeNull()
  expect(screen.getAllByText('البيع').length).toBeGreaterThan(0)
})

it('wires every nav route to a screen — none falls through to the coming-soon placeholder', () => {
  const wired = Object.keys(ROUTES)
  for (const item of NAV_ITEMS) expect(wired).toContain(item.key)
})
