import * as React from 'react'
import { Wallet } from 'lucide-react'
import { t, type TKey } from '../i18n'
import { MoneyAmount, BackupPill } from '../components'
import { useAppStore } from '../stores/root'

export function TopBar(): React.JSX.Element {
  const route = useAppStore((s) => s.route)
  const drawerBalance = useAppStore((s) => s.drawerBalance)
  const questionKey = `screenQuestion.${route}` as TKey

  return (
    <header
      style={{
        height: 'var(--topbar-height)',
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 'var(--space-4)',
        paddingInline: 'var(--space-7)',
        background: 'var(--surface-card)',
        borderBottom: '1px solid var(--border-subtle)',
      }}
    >
      <h1
        style={{
          margin: 0,
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-xl)',
          fontWeight: 'var(--weight-bold)',
          color: 'var(--text-strong)',
        }}
      >
        {t(questionKey)}
      </h1>

      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            padding: '7px var(--space-4)',
            borderRadius: 'var(--radius-full)',
            background: 'var(--money-in-wash)',
            border: '1px solid var(--money-in-border)',
          }}
        >
          <Wallet size={18} color="var(--money-in)" aria-hidden="true" />
          <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-medium)', color: 'var(--money-in)' }}>
            {t('topBar.drawer')}
          </span>
          <MoneyAmount value={drawerBalance} size="sm" tone="in" />
        </span>
        <BackupPill status="ok" />
      </div>
    </header>
  )
}
