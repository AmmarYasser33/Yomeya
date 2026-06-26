import * as React from 'react'
import {
  ShoppingCart,
  Package,
  NotebookTabs,
  Truck,
  ReceiptText,
  Wallet,
  Moon,
  ChartNoAxesColumn,
  Settings,
  LogOut,
  Lock,
  type LucideIcon,
} from 'lucide-react'
import { t } from '../i18n'
import { NAV_ITEMS } from './nav'
import { useAppStore } from '../stores/root'
import { lockBooks } from '../lib/session'

const ICONS: Record<string, LucideIcon> = {
  'shopping-cart': ShoppingCart,
  package: Package,
  'notebook-tabs': NotebookTabs,
  truck: Truck,
  'receipt-text': ReceiptText,
  wallet: Wallet,
  moon: Moon,
  'chart-no-axes-column': ChartNoAxesColumn,
  settings: Settings,
}

export function Sidebar(): React.JSX.Element {
  const route = useAppStore((s) => s.route)
  const setRoute = useAppStore((s) => s.setRoute)
  const booksLocked = useAppStore((s) => s.booksLocked)

  return (
    <nav
      style={{
        width: 'var(--sidebar-width)',
        flexShrink: 0,
        height: '100vh',
        background: 'var(--surface-brand)',
        color: 'var(--text-on-brand)',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'var(--font-ui)',
      }}
    >
      <div
        style={{
          height: 'var(--topbar-height)',
          display: 'flex',
          alignItems: 'center',
          paddingInline: 'var(--space-6)',
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--weight-bold)',
          letterSpacing: '0.01em',
        }}
      >
        {t('app.wordmark')}
      </div>

      <ul style={{ listStyle: 'none', margin: 0, padding: 'var(--space-3)', flex: 1, display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
        {NAV_ITEMS.map((item) => {
          const Icon = ICONS[item.icon]
          const active = route === item.key
          return (
            <li key={item.key} style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setRoute(item.key)}
                aria-current={active ? 'page' : undefined}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-3)',
                  padding: '0 var(--space-4)',
                  height: 'var(--control-md)',
                  borderRadius: 'var(--radius-md)',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'start',
                  fontFamily: 'inherit',
                  fontSize: 'var(--text-md)',
                  fontWeight: active ? 'var(--weight-semibold)' : 'var(--weight-medium)',
                  color: active ? 'var(--white)' : 'var(--text-on-brand)',
                  background: active ? 'rgba(255,255,255,0.12)' : 'transparent',
                }}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      insetInlineEnd: 0,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: '3px',
                      height: '24px',
                      borderRadius: 'var(--radius-full)',
                      background: 'var(--white)',
                    }}
                  />
                )}
                {Icon && <Icon size={20} aria-hidden="true" />}
                <span>{t(item.labelKey)}</span>
                {item.protected && booksLocked && (
                  <Lock size={14} aria-label={t('nav.locked')} style={{ opacity: 0.7, flexShrink: 0 }} />
                )}
                {item.fkey && (
                  <span style={{ marginInlineStart: 'auto', fontFamily: 'var(--font-number)', fontSize: 'var(--text-xs)', opacity: 0.7 }}>
                    {item.fkey}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>

      <div style={{ padding: 'var(--space-3)', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        <button
          type="button"
          onClick={() => void lockBooks()}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
            padding: '0 var(--space-4)',
            height: 'var(--control-md)',
            borderRadius: 'var(--radius-md)',
            border: 'none',
            cursor: 'pointer',
            textAlign: 'start',
            fontFamily: 'inherit',
            fontSize: 'var(--text-md)',
            fontWeight: 'var(--weight-medium)',
            color: 'var(--text-on-brand)',
            background: 'transparent',
          }}
        >
          <LogOut size={20} aria-hidden="true" />
          <span>{t('app.lock')}</span>
        </button>
      </div>
    </nav>
  )
}
