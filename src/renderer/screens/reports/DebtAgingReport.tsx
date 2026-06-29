import { MoneyAmount, DebtAgeBadge, EmptyState } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'
import type { RouterOutputs } from '../../lib/trpc'
import { ReportCard } from './ReportCard'
import { ReportSkeleton, ReportError } from './ReportStates'
import { ReportTable } from './ReportTable'

type AgingRow = RouterOutputs['reports']['debtAging'][number]

export function DebtAgingTable({ rows }: { rows: AgingRow[] }) {
  if (rows.length === 0) return <EmptyState title={t('reports.debt.empty')} />
  return (
    <ReportTable
      headers={[t('reports.debt.name'), t('reports.debt.balance'), t('reports.debt.age')]}
      rows={rows.map((r) => [
        r.name,
        <MoneyAmount key="bal" value={r.balance} tone="out" />,
        <DebtAgeBadge key="age" days={r.ageDays} />,
      ])}
      align={['start', 'end', 'start']}
    />
  )
}

export function DebtAgingReport() {
  const q = trpc.reports.debtAging.useQuery()
  if (q.isLoading)
    return (
      <ReportCard title={t('reports.list.debtAging')}>
        <ReportSkeleton />
      </ReportCard>
    )
  if (q.isError)
    return (
      <ReportCard title={t('reports.list.debtAging')}>
        <ReportError onRetry={() => q.refetch()} />
      </ReportCard>
    )
  return (
    <ReportCard title={t('reports.list.debtAging')}>
      <DebtAgingTable rows={q.data!} />
    </ReportCard>
  )
}
