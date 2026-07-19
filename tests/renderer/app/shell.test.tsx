// @vitest-environment jsdom
import { render, screen, fireEvent } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

// The TopBar fetches the drawer balance + backup status via the provider hooks; the Shell fetches
// license status + first-run state the same way. Stub them all so the shell renders without a real
// tRPC Provider. makeTrpcClient throws (no bridge) — Shell no longer calls it, but other code may.
let licenseStatus: { mode: 'active' | 'trial' | 'readonly' } | undefined = { mode: 'trial' }
let firstRunState: { done: boolean } | undefined = { done: true }
let trialState: { clockRolledBack: boolean } | undefined = { clockRolledBack: false }

vi.mock('../../../src/renderer/lib/trpc', async (orig) => {
  const actual = (await orig()) as Record<string, unknown>
  return {
    ...actual,
    makeTrpcClient: () => { throw new Error('no bridge in jsdom') },
    trpc: {
      useUtils: () => ({ license: { status: { invalidate: () => {} }, trialState: { invalidate: () => {} } } }),
      cash: {
        drawerBalance: { useQuery: () => ({ data: undefined }) },
        deposit: { useMutation: () => ({ mutateAsync: async () => ({}) }) },
      },
      backup: { status: { useQuery: () => ({ data: undefined }) } },
      license: {
        status: { useQuery: () => ({ data: licenseStatus, refetch: () => {} }) },
        trialState: { useQuery: () => ({ data: trialState }) },
        deviceCode: { useQuery: () => ({ data: undefined }) },
        activate: { useMutation: () => ({ mutateAsync: async () => ({}) }) },
      },
      onboarding: {
        firstRunState: { useQuery: () => ({ data: firstRunState, refetch: () => {} }) },
        completeFirstRun: { useMutation: () => ({ mutateAsync: async () => ({}) }) },
      },
      settings: {
        setShop: { useMutation: () => ({ mutateAsync: async () => ({}) }) },
      },
      inventory: {
        createItem: { useMutation: () => ({ mutateAsync: async () => ({}) }) },
      },
      system: {
        openWhatsapp: { useMutation: () => ({ mutate: () => {} }) },
      },
    },
  }
})

vi.mock('../../../src/renderer/screens/onboarding/help-videos', () => ({
  hasHelpVideo: () => true,
  HELP_VIDEO_SCREENS: new Set(),
}))

import { Shell, ROUTES } from '../../../src/renderer/app/Shell'
import { useAppStore } from '../../../src/renderer/stores/root'
import { useOnboardingStore } from '../../../src/renderer/stores/onboarding'
import { NAV_ITEMS } from '../../../src/renderer/app/nav'

beforeEach(() => {
  licenseStatus = { mode: 'trial' }
  firstRunState = { done: true }
  trialState = { clockRolledBack: false }
  useAppStore.getState().unlock()
  useAppStore.setState({ booksLocked: false, readOnly: false })
  useAppStore.getState().setRoute('sale')
  useOnboardingStore.getState().closeHelp()
})

it('renders an RTL shell with the sale nav label', () => {
  const { container } = render(<Shell />)
  expect(container.querySelector('[dir="rtl"]')).not.toBeNull()
  expect(screen.getAllByText('البيع').length).toBeGreaterThan(0)
})

it('wires every nav route to a screen — none falls through to the coming-soon placeholder', () => {
  const wired = Object.keys(ROUTES)
  for (const item of NAV_ITEMS) expect(wired).toContain(item.key)
})

it('mounts the activation screen when the clock has been rolled back', () => {
  trialState = { clockRolledBack: true }
  render(<Shell />)
  expect(screen.getByRole('alertdialog')).toBeTruthy()
})

it('keeps the normal shell open (soft read-only) when the trial has simply expired', () => {
  licenseStatus = { mode: 'readonly' }
  trialState = { clockRolledBack: false }
  render(<Shell />)
  expect(screen.getAllByText('البيع').length).toBeGreaterThan(0)
  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(screen.queryByText('كود الجهاز')).toBeNull()
})

it('mounts the first-run wizard when onboarding is not done (trial/active)', () => {
  licenseStatus = { mode: 'trial' }
  firstRunState = { done: false }
  render(<Shell />)
  expect(screen.getByRole('dialog', { name: 'أهلًا بيك في يومية — 4 خطوات وتبدأ' })).toBeTruthy()
})

it('mounts the first-run wizard for an active license too', () => {
  licenseStatus = { mode: 'active' }
  firstRunState = { done: false }
  render(<Shell />)
  expect(screen.getByRole('dialog', { name: 'أهلًا بيك في يومية — 4 خطوات وتبدأ' })).toBeTruthy()
})

it('opens the help overlay on F1 in the unlocked shell', () => {
  render(<Shell />)
  fireEvent.keyDown(window, { key: 'F1' })
  expect(screen.getByRole('dialog', { name: 'شرح سريع' })).toBeTruthy()
})

it('opens the help overlay via the TopBar help button', () => {
  render(<Shell />)
  fireEvent.click(screen.getByText('مساعدة'))
  expect(screen.getByRole('dialog', { name: 'شرح سريع' })).toBeTruthy()
})

it('keeps the help button reachable when the books are locked (sales-only mode)', () => {
  useAppStore.setState({ booksLocked: true })
  render(<Shell />)
  expect(screen.getByText('مساعدة')).toBeTruthy()
})

it('wires the real hasHelpVideo into HelpOverlay instead of a hardcoded false', () => {
  const { container } = render(<Shell />)
  fireEvent.keyDown(window, { key: 'F1' })
  expect(container.querySelector('video')).not.toBeNull()
})
