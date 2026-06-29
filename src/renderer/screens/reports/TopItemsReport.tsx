import * as React from 'react'
import { MoneyAmount, Badge, EmptyState } from '../../components'
import { t } from '../../i18n'
import { useAppStore } from '../../stores/root'
import { trpc } from '../../lib/trpc'
import { ReportCard } from './ReportCard'
import { ReportSkeleton, ReportError } from './ReportStates'

const rowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 'var(--space-3)',
  padding: 'var(--space-3) 0',
  borderBottom: '1px solid var(--border-subtle)',
}

const nameStyle: React.CSSProperties = {
  fontFamily: 'var(--font-ui)',
  fontSize: 'var(--text-md)',
  color: 'var(--text-body)',
}

const qtyStyle: React.CSSProperties = {
  color: 'var(--text-muted)',
  fontWeight: 'var(--weight-medium)',
}

export function TopItemsReport() {
  const period = useAppStore((s) => s.period)
  const q = trpc.reports.topItems.useQuery({ period })

  if (q.isLoading) return <ReportSkeleton />
  if (q.isError) return <ReportError onRetry={() => q.refetch()} />

  const r = q.data!
  if (r.bySales.length === 0) return <EmptyState title={t('reports.top.empty')} />

  const salesIds = r.bySales.map((row) => row.itemId).join(',')
  const marginIds = r.byMargin.map((row) => row.itemId).join(',')
  const setsDiffer = salesIds !== marginIds

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)' }}>
      <ReportCard title={t('reports.top.bestSellers')}>
        <div>
          {r.bySales.map((row) => (
            <div key={`s-${row.itemId}`} style={rowStyle}>
              <span style={nameStyle}>
                {row.name}{' '}
                <span style={qtyStyle}>
                  (<span className="yomeya-num">{row.qtySold}</span> {t('reports.top.qty')})
                </span>
              </span>
              <MoneyAmount value={row.salesTotal} />
            </div>
          ))}
        </div>
      </ReportCard>

      <ReportCard
        title={t('reports.top.bestMargin')}
        action={setsDiffer ? <Badge tone="brand">{t('reports.top.different')}</Badge> : undefined}
      >
        <div>
          {r.byMargin.map((row) => (
            <div key={`m-${row.itemId}`} style={rowStyle}>
              <span style={nameStyle}>{row.name}</span>
              <MoneyAmount value={row.margin} tone="in" />
            </div>
          ))}
        </div>
        {r.provisionalCount > 0 && (
          <small
            role="note"
            style={{
              fontFamily: 'var(--font-ui)',
              fontSize: 'var(--text-sm)',
              color: 'var(--text-muted)',
            }}
          >
            {t('reports.provisionalNote')}
          </small>
        )}
      </ReportCard>
    </div>
  )
}
