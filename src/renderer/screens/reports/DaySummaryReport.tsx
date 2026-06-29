import { TrendingUp, Receipt, Clock, Wallet } from 'lucide-react'
import { StatCard, EmptyState } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { ReportSkeleton, ReportError } from './ReportStates'

export function DaySummaryReport() {
  const q = trpc.reports.daySummary.useQuery({})
  if (q.isLoading) return <ReportSkeleton />
  if (q.isError) return <ReportError onRetry={() => q.refetch()} />
  const s = q.data!
  if (s.invoiceCount === 0 && s.expenses === 0)
    return <EmptyState title={t('reports.day.empty')} />
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: 'var(--space-4)',
      }}
    >
      <StatCard
        label={t('reports.day.profit')}
        value={s.grossProfit}
        money
        tone="in"
        icon={<TrendingUp />}
      />
      <StatCard
        label={t('reports.day.sales')}
        value={s.sales}
        money
        sub={`${s.invoiceCount} ${t('reports.day.invoiceCount')}`}
        icon={<Receipt />}
      />
      <StatCard
        label={t('reports.day.newCredit')}
        value={s.newCredit}
        money
        tone="out"
        icon={<Clock />}
      />
      <StatCard
        label={t('reports.day.expenses')}
        value={s.expenses}
        money
        tone="out"
        icon={<Wallet />}
      />
    </div>
  )
}
