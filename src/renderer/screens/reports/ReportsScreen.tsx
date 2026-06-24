import { useAppStore } from '../../stores/root'
import { t } from '../../i18n'
import { ReportRail } from './ReportRail'
import { DaySummaryReport } from './DaySummaryReport'
import { MonthlyPnlReport } from './MonthlyPnlReport'
import { TopItemsReport } from './TopItemsReport'
import { LowStockReport } from './LowStockReport'
import { DebtAgingReport } from './DebtAgingReport'
import { CashStatementReport } from './CashStatementReport'

export default function ReportsScreen() {
  const activeReport = useAppStore((s) => s.activeReport)
  const setActiveReport = useAppStore((s) => s.setActiveReport)
  const content = {
    daySummary: <DaySummaryReport />,
    monthlyPnl: <MonthlyPnlReport />,
    topItems: <TopItemsReport />,
    lowStock: <LowStockReport />,
    debtAging: <DebtAgingReport />,
    cashStatement: <CashStatementReport />,
  }[activeReport]
  return (
    <div>
      <header>
        <h1>{t('reports.title')}</h1>
        <p>{t('reports.question')}</p>
      </header>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 16, padding: 24 }}>
        <section>{content}</section>
        <ReportRail active={activeReport} onSelect={setActiveReport} />
      </div>
    </div>
  )
}
