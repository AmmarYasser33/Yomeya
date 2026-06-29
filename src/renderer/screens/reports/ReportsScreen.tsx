import { useAppStore } from '../../stores/root'
import { t } from '../../i18n'
import { ReportRail } from './ReportRail'
import { PeriodPicker } from './PeriodPicker'
import { ExportButton } from './ExportButton'
import { DaySummaryReport } from './DaySummaryReport'
import { MonthlyPnlReport } from './MonthlyPnlReport'
import { TopItemsReport } from './TopItemsReport'
import { LowStockReport } from './LowStockReport'
import { DebtAgingReport } from './DebtAgingReport'
import { CashStatementReport } from './CashStatementReport'

export default function ReportsScreen() {
  const activeReport = useAppStore((s) => s.activeReport)
  const setActiveReport = useAppStore((s) => s.setActiveReport)
  const period = useAppStore((s) => s.period)
  const setPeriod = useAppStore((s) => s.setPeriod)
  const content = {
    daySummary: <DaySummaryReport />,
    monthlyPnl: <MonthlyPnlReport />,
    topItems: <TopItemsReport />,
    lowStock: <LowStockReport />,
    debtAging: <DebtAgingReport />,
    cashStatement: <CashStatementReport />,
  }[activeReport]
  // The month stepper only governs the period-windowed reports; the rest are fixed to "today" / "now".
  const showPeriod = activeReport === 'monthlyPnl' || activeReport === 'topItems'
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-6)',
        padding: 'var(--space-6)',
        background: 'var(--bg-app)',
        minHeight: '100%',
      }}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 'var(--space-4)',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
          <h2
            style={{
              fontFamily: 'var(--font-ui)',
              fontSize: 'var(--text-xl)',
              fontWeight: 'var(--weight-bold)',
              color: 'var(--text-strong)',
            }}
          >
            {t('reports.title')}
          </h2>
          <p
            style={{
              fontFamily: 'var(--font-ui)',
              fontSize: 'var(--text-sm)',
              color: 'var(--text-muted)',
            }}
          >
            {t('reports.question')}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          {showPeriod && <PeriodPicker period={period} onChange={setPeriod} />}
          <ExportButton report={activeReport} period={period} />
        </div>
      </header>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 300px',
          gap: 'var(--space-6)',
          alignItems: 'start',
        }}
      >
        <section style={{ minWidth: 0 }}>{content}</section>
        <ReportRail active={activeReport} onSelect={setActiveReport} />
      </div>
    </div>
  )
}
