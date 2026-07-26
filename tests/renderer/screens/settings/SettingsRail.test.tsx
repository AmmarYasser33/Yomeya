// @vitest-environment jsdom
import { render, screen, fireEvent } from '@testing-library/react'
import { it, expect, vi } from 'vitest'
import { SettingsRail } from '../../../../src/renderer/screens/settings/SettingsRail'
import { SETTINGS_SECTIONS } from '../../../../src/renderer/app/settings/registry'
import { t } from '../../../../src/renderer/i18n'

// The rail replaced a seven-card scroll: one click per errand, no scrolling to reach the printer.

it('lists every section as a labelled row, never an icon alone', () => {
  render(<SettingsRail active="shop" onSelect={() => {}} />)
  for (const key of SETTINGS_SECTIONS) {
    expect(screen.getByText(t(`settings.sections.${key}` as const))).toBeTruthy()
    expect(screen.getByText(t(`settings.sections.${key}Sub` as const))).toBeTruthy()
  }
  expect(screen.getAllByRole('button')).toHaveLength(SETTINGS_SECTIONS.length)
})

it('marks only the active section as current', () => {
  render(<SettingsRail active="printer" onSelect={() => {}} />)
  const current = screen.getAllByRole('button').filter((b) => b.getAttribute('aria-current') === 'true')
  expect(current).toHaveLength(1)
  expect(current[0].textContent).toContain(t('settings.sections.printer'))
})

it('reports the picked section key', () => {
  const onSelect = vi.fn()
  render(<SettingsRail active="shop" onSelect={onSelect} />)
  fireEvent.click(screen.getByText(t('settings.sections.backup')))
  expect(onSelect).toHaveBeenCalledWith('backup')
})

it('names the rail for assistive tech', () => {
  render(<SettingsRail active="shop" onSelect={() => {}} />)
  expect(screen.getByRole('navigation', { name: t('settings.sectionsHeading') })).toBeTruthy()
})
