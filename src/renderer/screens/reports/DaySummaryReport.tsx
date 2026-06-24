import { StatCard, EmptyState } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'

export function DaySummaryReport() {
  const q = trpc.reports.daySummary.useQuery({})
  if (q.isLoading) return <div>{t('reports.loading')}</div>
  const s = q.data!
  if (s.invoiceCount === 0 && s.expenses === 0)
    return <EmptyState title={t('reports.day.empty')} />
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      <StatCard label={t('reports.day.profit')} value={s.grossProfit} money tone="in" />
      <StatCard label={t('reports.day.sales')} value={s.sales} money sub={`${s.invoiceCount} ${t('reports.day.invoiceCount')}`} />
      <StatCard label={t('reports.day.newCredit')} value={s.newCredit} money tone="out" />
      <StatCard label={t('reports.day.expenses')} value={s.expenses} money tone="out" />
    </div>
  )
}
