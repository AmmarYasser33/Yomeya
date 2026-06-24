import { MoneyAmount, EmptyState } from '../../components'
import { t } from '../../i18n'
import { useAppStore } from '../../stores/root'
import { trpc } from '../../lib/trpc'

export function TopItemsReport() {
  const period = useAppStore((s) => s.period)
  const q = trpc.reports.topItems.useQuery({ period })
  if (q.isLoading) return <div>{t('reports.loading')}</div>
  const r = q.data!
  if (r.bySales.length === 0) return <EmptyState title={t('reports.top.empty')} />
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
      <section>
        <h3>{t('reports.top.bestSellers')}</h3>
        {r.bySales.map((row) => (
          <div key={`s-${row.itemId}`} style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>{row.name} ({row.qtySold} {t('reports.top.qty')})</span>
            <MoneyAmount value={row.salesTotal} />
          </div>
        ))}
      </section>
      <section>
        <h3>{t('reports.top.bestMargin')}</h3>
        {r.byMargin.map((row) => (
          <div key={`m-${row.itemId}`} style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>{row.name}</span>
            <MoneyAmount value={row.margin} tone="in" />
          </div>
        ))}
        {r.provisionalCount > 0 && <small role="note">{t('reports.provisionalNote')}</small>}
      </section>
    </div>
  )
}
