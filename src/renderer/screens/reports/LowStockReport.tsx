import { EmptyState } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'
import type { RouterOutputs } from '../../lib/trpc'

type LowStockRow = RouterOutputs['reports']['lowStock'][number]

export function LowStockTable({ rows }: { rows: LowStockRow[] }) {
  if (rows.length === 0) return <EmptyState title={t('reports.low.empty')} />
  return (
    <table>
      <thead><tr><th>{t('reports.low.name')}</th><th>{t('reports.low.qty')}</th><th>{t('reports.low.reorder')}</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={`${r.level}-${r.variantId ?? r.itemId}`}>
            <td>{r.name}</td><td>{r.qty}</td><td>{r.reorderLevel}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function LowStockReport() {
  const q = trpc.reports.lowStock.useQuery()
  if (q.isLoading) return <div>{t('reports.loading')}</div>
  return (
    <section>
      <header style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h2>{t('reports.low.heading')}</h2>
        <button type="button" onClick={() => window.print()}>{t('reports.low.print')}</button>
      </header>
      <LowStockTable rows={q.data!} />
    </section>
  )
}
