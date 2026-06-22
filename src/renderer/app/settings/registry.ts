import type { ComponentType } from 'react'
import type { TKey } from '../../i18n'

export interface SettingsPanel {
  key: string
  titleKey: TKey
  Component: ComponentType
}

export const settingsPanels: SettingsPanel[] = []

export function registerSettingsPanel(panel: SettingsPanel): void {
  if (settingsPanels.some((p) => p.key === panel.key)) return
  settingsPanels.push(panel)
}
