import * as React from 'react'
import { Button, EmptyState } from '../../components'
import { t } from '../../i18n'

/**
 * Loading placeholder for a report — calm warm-paper bars, no spinner. Static by design (no pulse),
 * so it stays still under the brand's calm-motion rule and needs no reduced-motion branch.
 */
export function ReportSkeleton({ rows = 5 }: { rows?: number }): React.JSX.Element {
  return (
    <div aria-hidden="true" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          style={{
            height: 22,
            width: i === 0 ? '45%' : '100%',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--surface-sunken)',
          }}
        />
      ))}
    </div>
  )
}

/** Gentle, blame-free error state with a retry — never alarming. */
export function ReportError({ onRetry }: { onRetry: () => void }): React.JSX.Element {
  return (
    <EmptyState
      title={t('reports.error')}
      action={
        <Button variant="secondary" onClick={onRetry}>
          {t('reports.retry')}
        </Button>
      }
    />
  )
}
