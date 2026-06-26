import type { TKey } from '../i18n'

export interface NavItem {
  key: string
  labelKey: TKey
  icon: string
  fkey?: string
  // The "books": every section except POS selling is PIN-gated (its router uses protectedProcedure),
  // so it shows a lock icon in the nav while the books are locked.
  protected?: boolean
}

export const NAV_ITEMS: readonly NavItem[] = [
  { key: 'sale', labelKey: 'nav.sale', icon: 'shopping-cart' },
  { key: 'inventory', labelKey: 'nav.inventory', icon: 'package', protected: true },
  { key: 'customers', labelKey: 'nav.customers', icon: 'notebook-tabs', protected: true },
  { key: 'suppliers', labelKey: 'nav.suppliers', icon: 'truck', protected: true },
  { key: 'expenses', labelKey: 'nav.expenses', icon: 'receipt-text', protected: true },
  { key: 'drawer', labelKey: 'nav.drawer', icon: 'wallet', protected: true },
  { key: 'close', labelKey: 'nav.close', icon: 'moon', fkey: 'F9', protected: true },
  { key: 'reports', labelKey: 'nav.reports', icon: 'chart-no-axes-column', protected: true },
  { key: 'settings', labelKey: 'nav.settings', icon: 'settings', protected: true },
] as const

export type NavKey = (typeof NAV_ITEMS)[number]['key']
