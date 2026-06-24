// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { it, expect } from 'vitest'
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
