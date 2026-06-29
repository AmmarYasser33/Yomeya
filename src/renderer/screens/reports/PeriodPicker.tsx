import * as React from 'react'
import { ChevronRight, ChevronLeft } from 'lucide-react'
import { Button } from '../../components'
import { t, formatMonth } from '../../i18n'
import type { RouterInputs } from '../../lib/trpc'

type ReportPeriod = RouterInputs['reports']['exportCsv']['period']

function thisMonth(): string {
  return new Date().toISOString().slice(0, 7)
}

// Step a 'YYYY-MM' string by whole months. Pure UTC calendar math on the label — the figures behind
// it are still bucketed by the 6am-Cairo business day in Main.
function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + delta, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

export interface PeriodPickerProps {
  period: ReportPeriod
  onChange: (p: ReportPeriod) => void
}

/** Month stepper: «الشهر اللي فات | مايو 2026 | الشهر اللي جه». Next is capped at the current month. */
export function PeriodPicker({ period, onChange }: PeriodPickerProps): React.JSX.Element {
  const month = period.kind === 'month' ? period.month : thisMonth()
  const atCurrent = month >= thisMonth()
  return (
    <div
      role="group"
      aria-label={t('reports.period.aria')}
      style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}
    >
      <Button
        variant="secondary"
        size="sm"
        icon={<ChevronRight size={18} aria-hidden />}
        onClick={() => onChange({ kind: 'month', month: shiftMonth(month, -1) })}
      >
        {t('reports.period.prev')}
      </Button>
      <span
        style={{
          minWidth: 132,
          textAlign: 'center',
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-lg)',
          fontWeight: 'var(--weight-bold)',
          color: 'var(--text-strong)',
        }}
      >
        {formatMonth(month)}
      </span>
      <Button
        variant="secondary"
        size="sm"
        icon={<ChevronLeft size={18} aria-hidden />}
        disabled={atCurrent}
        onClick={() => onChange({ kind: 'month', month: shiftMonth(month, 1) })}
      >
        {t('reports.period.next')}
      </Button>
    </div>
  )
}
