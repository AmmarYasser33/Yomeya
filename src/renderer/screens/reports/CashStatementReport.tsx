import { MoneyAmount, EmptyState } from '../../components'
import { t, formatDateTime, type TKey } from '../../i18n'
import type { Movement } from '../../../main/routers/cash'
import { useAppStore } from '../../stores/root'
import { trpc } from '../../lib/trpc'
import { ReportCard } from './ReportCard'
import { ReportTable } from './ReportTable'
import { ReportSkeleton, ReportError } from './ReportStates'

// Every movement type carries its own localized label — the row identity, not a fallback. The
// Record<Movement['type'], …> is exhaustive at compile time: a new movement type won't type-check
// until it gets a label here. Mirrors DrawerScreen's map.
const MOVEMENT_LABEL: Record<Movement['type'], TKey> = {
  sale_cash: 'cash.types.sale_cash',
  customer_payment: 'cash.types.customer_payment',
  opening_deposit: 'cash.types.opening_deposit',
  purchase_cash: 'cash.types.purchase_cash',
  supplier_payment: 'cash.types.supplier_payment',
  expense: 'cash.types.expense',
  owner_draw: 'cash.types.owner_draw',
  return_refund: 'cash.types.return_refund',
  close_adjustment: 'cash.types.close_adjustment',
}

export function CashStatementReport() {
  const period = useAppStore((s) => s.period)
  const filter = period.kind === 'range' ? { fromMs: period.fromMs, toMs: period.toMs } : {}
  const q = trpc.reports.cashStatement.useQuery({ filter })

  const title = t('reports.list.cashStatement')

  if (q.isLoading) {
    return (
      <ReportCard title={title}>
        <ReportSkeleton />
      </ReportCard>
    )
  }
  if (q.isError) {
    return (
      <ReportCard title={title}>
        <ReportError onRetry={() => q.refetch()} />
      </ReportCard>
    )
  }

  const rows = q.data!
  if (rows.length === 0) {
    return (
      <ReportCard title={title}>
        <EmptyState title={t('reports.cash.empty')} />
      </ReportCard>
    )
  }

  return (
    <ReportCard title={title}>
      <ReportTable
        headers={[t('reports.cash.date'), t('reports.cash.type'), t('reports.cash.note'), t('reports.cash.amount')]}
        rows={rows.map((m) => {
          const k = MOVEMENT_LABEL[m.type as Movement['type']]
          return [
            formatDateTime(m.createdAt),
            k ? t(k) : m.type,
            m.note ?? '',
            <MoneyAmount key="amt" value={m.signed} tone={m.signed >= 0 ? 'in' : 'out'} />,
          ]
        })}
        align={['start', 'start', 'start', 'end']}
      />
    </ReportCard>
  )
}
