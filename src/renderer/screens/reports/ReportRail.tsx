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
  return (
    <nav aria-label={t('reports.listHeading')} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <h2>{t('reports.listHeading')}</h2>
      {REPORTS.map(({ key, Icon }) => (
        <button
          key={key}
          type="button"
          aria-current={active === key}
          onClick={() => onSelect(key)}
          style={{ background: active === key ? 'var(--row-active)' : 'transparent', textAlign: 'start' }}
        >
          <Icon size={18} aria-hidden />
          <span>{t(`reports.list.${key}` as const)}</span>
          <small>{t(`reports.listSub.${key}` as const)}</small>
        </button>
      ))}
    </nav>
  )
}
