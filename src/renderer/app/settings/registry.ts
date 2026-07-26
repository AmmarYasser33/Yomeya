import type { ComponentType } from 'react'
import type { TKey } from '../../i18n'

/**
 * The settings screen's six sections, in rail order. A panel declares which one it belongs to; the
 * rail is a Record over this union, so a new section without a rail entry is a compile error.
 */
export const SETTINGS_SECTIONS = ['shop', 'security', 'backup', 'printer', 'program', 'tools'] as const

export type SettingsSectionKey = (typeof SETTINGS_SECTIONS)[number]

export interface SettingsPanel {
  key: string
  section: SettingsSectionKey
  titleKey: TKey
  Component: ComponentType
}

export const settingsPanels: SettingsPanel[] = []

export function registerSettingsPanel(panel: SettingsPanel): void {
  if (settingsPanels.some((p) => p.key === panel.key)) return
  settingsPanels.push(panel)
}

/** Registration order within a section is its render order in the pane. */
export function panelsForSection(section: SettingsSectionKey): SettingsPanel[] {
  return settingsPanels.filter((p) => p.section === section)
}
