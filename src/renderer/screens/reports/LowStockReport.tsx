import { Printer } from 'lucide-react'
import { Button, EmptyState } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'
import type { RouterOutputs } from '../../lib/trpc'
import { ReportCard } from './ReportCard'
import { ReportError, ReportSkeleton } from './ReportStates'
import { ReportTable } from './ReportTable'

type LowStockRow = RouterOutputs['reports']['lowStock'][number]

export function LowStockTable({ rows }: { rows: LowStockRow[] }) {
  if (rows.length === 0) return <EmptyState title={t('reports.low.empty')} />
  return (
    <ReportTable
      headers={[t('reports.low.name'), t('reports.low.qty'), t('reports.low.reorder')]}
      rows={rows.map((r) => [
        r.name,
        <span
          key="qty"
          className="yomeya-num"
          style={r.qty <= 0 ? { color: 'var(--warn)', fontWeight: 'var(--weight-bold)' } : undefined}
        >
          {r.qty}
        </span>,
        <span key="reorder" className="yomeya-num">{r.reorderLevel}</span>,
      ])}
      align={['start', 'end', 'end']}
    />
  )
}

export function LowStockReport() {
  const q = trpc.reports.lowStock.useQuery()

  if (q.isLoading) {
    return (
      <ReportCard title={t('reports.low.heading')}>
        <ReportSkeleton />
      </ReportCard>
    )
  }

  if (q.isError) {
    return (
      <ReportCard title={t('reports.low.heading')}>
        <ReportError onRetry={() => q.refetch()} />
      </ReportCard>
    )
  }

  return (
    <ReportCard
      title={t('reports.low.heading')}
      action={
        <Button variant="secondary" size="sm" icon={<Printer size={18} />} onClick={() => window.print()}>
          {t('reports.low.print')}
        </Button>
      }
    >
      <LowStockTable rows={q.data!} />
    </ReportCard>
  )
}
