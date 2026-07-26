// @vitest-environment jsdom
import { it, expect } from 'vitest'
import { settingsPanels, panelsForSection, SETTINGS_SECTIONS } from '../../../../src/renderer/app/settings'

// The settings screen shows one section at a time, so a panel that declares a section nothing renders
// — or a section with no panels — is an empty screen the owner can navigate to. Both are caught here.

it('registers every panel under a known section', () => {
  expect(settingsPanels.length).toBeGreaterThan(0)
  for (const panel of settingsPanels) {
    expect(SETTINGS_SECTIONS).toContain(panel.section)
  }
})

it('leaves no section empty', () => {
  const empty = SETTINGS_SECTIONS.filter((s) => panelsForSection(s).length === 0)
  expect(empty).toEqual([])
})

it('accounts for every registered panel exactly once across the sections', () => {
  const routed = SETTINGS_SECTIONS.flatMap((s) => panelsForSection(s))
  expect(routed).toHaveLength(settingsPanels.length)
  expect(new Set(routed.map((p) => p.key)).size).toBe(settingsPanels.length)
})
