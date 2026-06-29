import { MoneyAmount } from '../../components'
import { t, formatMonth } from '../../i18n'
import { useAppStore } from '../../stores/root'
import { trpc } from '../../lib/trpc'
import type { RouterOutputs } from '../../lib/trpc'
import { ReportCard } from './ReportCard'
import { ReportSkeleton, ReportError } from './ReportStates'

type Pnl = RouterOutputs['reports']['monthlyPnl']

/** One stepped line of the statement: label at the inline-start, money at the inline-end. */
function Row({
  label,
  value,
  tone,
  strong,
}: {
  label: string
  value: number
  tone?: 'in' | 'out'
  strong?: boolean
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        gap: 'var(--space-4)',
        padding: 'var(--space-3) 0',
        borderBottom: '1px solid var(--border-subtle)',
      }}
    >
      <span
        style={{
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-md)',
          fontWeight: strong ? 'var(--weight-bold)' : 'var(--weight-medium)',
          color: strong ? 'var(--text-strong)' : 'var(--text-body)',
        }}
      >
        {label}
      </span>
      <MoneyAmount value={value} tone={tone} weight={strong ? 700 : 500} />
    </div>
  )
}

export function PnlLadder({ pnl }: { pnl: Pnl }) {
  const positive = pnl.netProfit >= 0
  return (
    <ReportCard title={`${t('reports.pnl.heading')} — ${formatMonth(pnl.month)}`}>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <Row label={t('reports.pnl.sales')} value={pnl.sales} />
        <Row label={t('reports.pnl.cogs')} value={-pnl.cogs} tone="out" />
        <Row label={t('reports.pnl.gross')} value={pnl.grossProfit} strong />
        <Row label={t('reports.pnl.expenses')} value={-pnl.expenses} tone="out" />
        {pnl.shrinkage > 0 && (
          <Row label={t('reports.pnl.shrinkage')} value={-pnl.shrinkage} tone="out" />
        )}
      </div>

      {/* The net figure is the hero — the largest, calmest thing on the card. */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'var(--space-4)',
          padding: 'var(--space-4)',
          borderRadius: 'var(--radius-md)',
          background: positive ? 'var(--money-in-wash)' : 'var(--money-out-wash)',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--font-ui)',
            fontSize: 'var(--text-lg)',
            fontWeight: 'var(--weight-bold)',
            color: 'var(--text-strong)',
          }}
        >
          {positive ? t('reports.pnl.net') : t('reports.pnl.netLoss')}
        </span>
        <MoneyAmount value={pnl.netProfit} tone={positive ? 'in' : 'out'} size="lg" weight={800} />
      </div>

      <hr
        style={{
          width: '100%',
          height: 0,
          border: 'none',
          borderTop: '1px solid var(--border-default)',
        }}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: 'var(--space-4)',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-ui)',
              fontSize: 'var(--text-md)',
              fontWeight: 'var(--weight-medium)',
              color: 'var(--text-muted)',
            }}
          >
            {t('reports.pnl.ownerDraw')}
          </span>
          <MoneyAmount value={-pnl.ownerDraw} tone="out" weight={500} />
        </div>

        {pnl.provisionalCount > 0 && (
          <small
            role="note"
            style={{
              fontFamily: 'var(--font-ui)',
              fontSize: 'var(--text-sm)',
              color: 'var(--warn)',
            }}
          >
            {t('reports.provisionalNote')}
          </small>
        )}
        <small
          style={{
            fontFamily: 'var(--font-ui)',
            fontSize: 'var(--text-sm)',
            color: 'var(--text-muted)',
          }}
        >
          {t('reports.pnl.footnote')}
        </small>
      </div>
    </ReportCard>
  )
}

export function MonthlyPnlReport() {
  const period = useAppStore((s) => s.period)
  const month = period.kind === 'month' ? period.month : new Date().toISOString().slice(0, 7)
  const q = trpc.reports.monthlyPnl.useQuery({ month })
  if (q.isLoading)
    return (
      <ReportCard>
        <ReportSkeleton />
      </ReportCard>
    )
  if (q.isError)
    return (
      <ReportCard>
        <ReportError onRetry={() => q.refetch()} />
      </ReportCard>
    )
  return <PnlLadder pnl={q.data!} />
}
