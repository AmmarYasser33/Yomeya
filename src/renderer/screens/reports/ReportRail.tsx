import * as React from 'react'
import { Sun, Scale, Trophy, Boxes, NotebookTabs, Wallet } from 'lucide-react'
import { t } from '../../i18n'
import type { RouterInputs } from '../../lib/trpc'

type ReportName = RouterInputs['reports']['exportCsv']['report']

const REPORTS: { key: ReportName; Icon: typeof Sun }[] = [
  { key: 'daySummary', Icon: Sun },
  { key: 'monthlyPnl', Icon: Scale },
  { key: 'topItems', Icon: Trophy },
  { key: 'lowStock', Icon: Boxes },
  { key: 'debtAging', Icon: NotebookTabs },
  { key: 'cashStatement', Icon: Wallet },
]

export function ReportRail({ active, onSelect }: { active: ReportName; onSelect: (r: ReportName) => void }) {
  const [hovered, setHovered] = React.useState<ReportName | null>(null)
  return (
    <nav
      aria-label={t('reports.listHeading')}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-3)',
        background: 'var(--surface-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-sm)',
        padding: 'var(--space-3)',
      }}
    >
      <h2
        style={{
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-xl)',
          fontWeight: 'var(--weight-bold)',
          color: 'var(--text-strong)',
          padding: 'var(--space-1) var(--space-2)',
        }}
      >
        {t('reports.listHeading')}
      </h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
        {REPORTS.map(({ key, Icon }) => {
          const isActive = active === key
          const isHovered = !isActive && hovered === key
          return (
            <button
              key={key}
              type="button"
              aria-current={isActive}
              onClick={() => onSelect(key)}
              onMouseEnter={() => setHovered(key)}
              onMouseLeave={() => setHovered((h) => (h === key ? null : h))}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 'var(--space-3)',
                width: '100%',
                textAlign: 'start',
                padding: 'var(--space-3)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid transparent',
                cursor: 'pointer',
                fontFamily: 'var(--font-ui)',
                background: isActive
                  ? 'var(--row-active)'
                  : isHovered
                    ? 'var(--brand-wash)'
                    : 'transparent',
                boxShadow: isActive ? 'inset 3px 0 0 0 var(--brand)' : 'none',
              }}
            >
              <Icon
                size={18}
                aria-hidden
                style={{
                  flexShrink: 0,
                  marginTop: 'var(--space-1)',
                  color: isActive ? 'var(--brand)' : 'var(--text-muted)',
                }}
              />
              <span style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', minWidth: 0 }}>
                <span
                  style={{
                    fontSize: 'var(--text-md)',
                    fontWeight: 'var(--weight-bold)',
                    color: 'var(--text-strong)',
                    lineHeight: 1.2,
                  }}
                >
                  {t(`reports.list.${key}` as const)}
                </span>
                <span
                  style={{
                    fontSize: 'var(--text-sm)',
                    color: 'var(--text-muted)',
                    lineHeight: 1.3,
                  }}
                >
                  {t(`reports.listSub.${key}` as const)}
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
