import { MoneyAmount, EmptyState } from '../../components'
import { t, formatDateTime } from '../../i18n'
import { useAppStore } from '../../stores/root'
import { trpc } from '../../lib/trpc'

export function CashStatementReport() {
  const period = useAppStore((s) => s.period)
  const filter = period.kind === 'range' ? { fromMs: period.fromMs, toMs: period.toMs } : {}
  const q = trpc.reports.cashStatement.useQuery({ filter })
  if (q.isLoading) return <div>{t('reports.loading')}</div>
  const rows = q.data!
  if (rows.length === 0) return <EmptyState title={t('reports.cash.empty')} />
  return (
    <table>
      <thead><tr><th>{t('reports.cash.date')}</th><th>{t('reports.cash.type')}</th><th>{t('reports.cash.note')}</th><th>{t('reports.cash.amount')}</th></tr></thead>
      <tbody>
        {rows.map((m) => (
          <tr key={m.id}>
            <td>{formatDateTime(m.createdAt)}</td>
            <td>{m.type}</td>
            <td>{m.note ?? ''}</td>
            <td><MoneyAmount value={m.signed} tone={m.signed >= 0 ? 'in' : 'out'} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
