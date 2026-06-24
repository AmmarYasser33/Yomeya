import { MoneyAmount, DebtAgeBadge, EmptyState } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'
import type { RouterOutputs } from '../../lib/trpc'

type AgingRow = RouterOutputs['reports']['debtAging'][number]

export function DebtAgingTable({ rows }: { rows: AgingRow[] }) {
  if (rows.length === 0) return <EmptyState title={t('reports.debt.empty')} />
  return (
    <table>
      <thead><tr><th>{t('reports.debt.name')}</th><th>{t('reports.debt.balance')}</th><th>{t('reports.debt.age')}</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.customerId}>
            <td>{r.name}</td>
            <td><MoneyAmount value={r.balance} tone="out" /></td>
            <td><DebtAgeBadge days={r.ageDays} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function DebtAgingReport() {
  const q = trpc.reports.debtAging.useQuery()
  if (q.isLoading) return <div>{t('reports.loading')}</div>
  return <DebtAgingTable rows={q.data!} />
}
