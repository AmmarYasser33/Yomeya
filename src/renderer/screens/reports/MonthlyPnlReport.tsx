import { MoneyAmount } from '../../components'
import { t } from '../../i18n'
import { useAppStore } from '../../stores/root'
import { trpc } from '../../lib/trpc'
import type { RouterOutputs } from '../../lib/trpc'

type Pnl = RouterOutputs['reports']['monthlyPnl']

function Row({ label, value, tone, sub, strong }: { label: string; value: number; tone?: 'in' | 'out'; sub?: string; strong?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: strong ? 800 : 500 }}>
      <span>{label}{sub ? ` ${sub}` : ''}</span>
      <MoneyAmount value={value} tone={tone} />
    </div>
  )
}

export function PnlLadder({ pnl }: { pnl: Pnl }) {
  const positive = pnl.netProfit >= 0
  return (
    <section aria-label={t('reports.pnl.heading')}>
      <h2>{t('reports.pnl.heading')}</h2>
      <Row label={t('reports.pnl.sales')} value={pnl.sales} />
      <Row label={t('reports.pnl.cogs')} value={-pnl.cogs} tone="out" />
      <Row label={t('reports.pnl.gross')} value={pnl.grossProfit} strong />
      <Row label={t('reports.pnl.expenses')} value={-pnl.expenses} tone="out" />
      {pnl.shrinkage > 0 && <Row label={t('reports.pnl.shrinkage')} value={-pnl.shrinkage} tone="out" />}
      <Row label={positive ? t('reports.pnl.net') : t('reports.pnl.netLoss')} value={pnl.netProfit} tone={positive ? 'in' : 'out'} strong />
      <hr />
      <Row label={t('reports.pnl.ownerDraw')} value={-pnl.ownerDraw} tone="out" />
      {pnl.provisionalCount > 0 && <small role="note">{t('reports.provisionalNote')}</small>}
      <small>{t('reports.pnl.footnote')}</small>
    </section>
  )
}

export function MonthlyPnlReport() {
  const period = useAppStore((s) => s.period)
  const month = period.kind === 'month' ? period.month : new Date().toISOString().slice(0, 7)
  const q = trpc.reports.monthlyPnl.useQuery({ month })
  if (q.isLoading) return <div>{t('reports.loading')}</div>
  return <PnlLadder pnl={q.data!} />
}
