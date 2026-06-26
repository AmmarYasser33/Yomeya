// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { it, expect, beforeEach } from 'vitest'
import { Sidebar } from '../../../src/renderer/app/Sidebar'
import { useAppStore } from '../../../src/renderer/stores/root'
import { NAV_ITEMS } from '../../../src/renderer/app/nav'
import { t } from '../../../src/renderer/i18n'

const LOCKED_LABEL = t('nav.locked')
const protectedCount = NAV_ITEMS.filter((i) => i.protected).length

beforeEach(() => { useAppStore.setState({ booksLocked: false }) })

it('shows no lock icons while the books are unlocked', () => {
  useAppStore.setState({ booksLocked: false })
  render(<Sidebar />)
  expect(screen.queryAllByLabelText(LOCKED_LABEL)).toHaveLength(0)
})

it('marks every protected nav item with a lock icon while the books are locked', () => {
  useAppStore.setState({ booksLocked: true })
  render(<Sidebar />)
  expect(screen.getAllByLabelText(LOCKED_LABEL)).toHaveLength(protectedCount)
  // sale is public — it must never carry a lock icon
  expect(NAV_ITEMS.find((i) => i.key === 'sale')?.protected).toBeFalsy()
})
