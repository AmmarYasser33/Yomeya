// @vitest-environment jsdom
import { render, screen, fireEvent } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

// The strip answers the screen's one question — «بياناتي في أمان؟» — before the owner clicks anything.

const backupData = vi.hoisted(() => ({ data: { pillStatus: 'ok', lastTime: '10:42م', pending: 0 } as unknown }))
const licenseData = vi.hoisted(() => ({ data: { activated: true, mode: 'active' } as unknown }))
const trialData = vi.hoisted(() => ({ data: { daysLeft: 14 } as unknown }))
const updaterData = vi.hoisted(() => ({ data: { state: 'idle' } as unknown }))

vi.mock('../../../../src/renderer/lib/trpc', () => ({
  trpc: {
    backup: { status: { useQuery: () => backupData } },
    license: {
      status: { useQuery: () => licenseData },
      trialState: { useQuery: () => trialData },
    },
    updater: { status: { useQuery: () => updaterData } },
  },
}))

import { SafetyStrip } from '../../../../src/renderer/screens/settings/SafetyStrip'
import { t } from '../../../../src/renderer/i18n'

beforeEach(() => {
  backupData.data = { pillStatus: 'ok', lastTime: '10:42م', pending: 0 }
  licenseData.data = { activated: true, mode: 'active' }
  trialData.data = { daysLeft: 14 }
  updaterData.data = { state: 'idle' }
})

it('reads out the three reassurances: backed up, licensed, up to date', () => {
  render(<SafetyStrip onOpenSection={() => {}} />)
  expect(screen.getByText(`${t('components.backupPill.ok')}:`)).toBeTruthy()
  expect(screen.getByText('10:42م')).toBeTruthy()
  expect(screen.getByText(t('settings.safety.licensed'))).toBeTruthy()
  expect(screen.getByText(t('updater.state_idle'))).toBeTruthy()
})

it('groups the chips under one accessible name', () => {
  render(<SafetyStrip onOpenSection={() => {}} />)
  expect(screen.getByRole('group', { name: t('settings.safety.groupLabel') })).toBeTruthy()
})

it('sends each chip to the section that owns it', () => {
  const onOpenSection = vi.fn()
  render(<SafetyStrip onOpenSection={onOpenSection} />)
  fireEvent.click(screen.getByText(`${t('components.backupPill.ok')}:`))
  expect(onOpenSection).toHaveBeenCalledWith('backup')
  fireEvent.click(screen.getByText(t('settings.safety.licensed')))
  expect(onOpenSection).toHaveBeenCalledWith('program')
})

it('counts down the trial instead of claiming a license', () => {
  licenseData.data = { activated: false, mode: 'trial' }
  trialData.data = { daysLeft: 3 }
  render(<SafetyStrip onOpenSection={() => {}} />)
  expect(screen.getByText(t('license.daysLeft').replace('{n}', '3'))).toBeTruthy()
  expect(screen.queryByText(t('settings.safety.licensed'))).toBeNull()
})

it('says the trial ended once the app is read-only', () => {
  licenseData.data = { activated: false, mode: 'readonly' }
  trialData.data = { daysLeft: 0 }
  render(<SafetyStrip onOpenSection={() => {}} />)
  expect(screen.getByText(t('settings.safety.trialEnded'))).toBeTruthy()
})

it('surfaces an available update without alarming about it', () => {
  updaterData.data = { state: 'available' }
  render(<SafetyStrip onOpenSection={() => {}} />)
  expect(screen.getByText(t('updater.state_available'))).toBeTruthy()
})

it('stays calm when a status query has not resolved yet', () => {
  backupData.data = undefined
  licenseData.data = undefined
  updaterData.data = undefined
  trialData.data = undefined
  render(<SafetyStrip onOpenSection={() => {}} />)
  // Defaults, never a blank strip or a crash: the pill assumes ok and the trial reads 0 days.
  expect(screen.getByRole('group', { name: t('settings.safety.groupLabel') })).toBeTruthy()
})
