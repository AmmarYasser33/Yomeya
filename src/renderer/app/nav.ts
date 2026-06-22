import type { TKey } from '../i18n'

export interface NavItem {
  key: string
  labelKey: TKey
  icon: string
  fkey?: string
}

export const NAV_ITEMS: readonly NavItem[] = [
  { key: 'sale', labelKey: 'nav.sale', icon: 'shopping-cart' },
  { key: 'inventory', labelKey: 'nav.inventory', icon: 'package' },
  { key: 'customers', labelKey: 'nav.customers', icon: 'notebook-tabs' },
  { key: 'suppliers', labelKey: 'nav.suppliers', icon: 'truck' },
  { key: 'expenses', labelKey: 'nav.expenses', icon: 'receipt-text' },
  { key: 'drawer', labelKey: 'nav.drawer', icon: 'wallet' },
  { key: 'close', labelKey: 'nav.close', icon: 'moon', fkey: 'F9' },
  { key: 'reports', labelKey: 'nav.reports', icon: 'chart-no-axes-column' },
  { key: 'settings', labelKey: 'nav.settings', icon: 'settings' },
] as const

export type NavKey = (typeof NAV_ITEMS)[number]['key']
