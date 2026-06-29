import * as React from 'react'

export interface ReportCardProps {
  /** Card title — rendered as a section h2 (the single page h1 is the TopBar question). */
  title?: React.ReactNode
  titleId?: string
  /** Optional trailing control in the header (e.g. a print/export button). */
  action?: React.ReactNode
  children: React.ReactNode
  style?: React.CSSProperties
}

/**
 * The report container — one white "page lifted off the desk": hairline border + soft warm shadow.
 * Never nest cards inside it (StatCard grids stand on their own).
 */
export function ReportCard({ title, titleId, action, children, style = {} }: ReportCardProps): React.JSX.Element {
  return (
    <section
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-4)',
        background: 'var(--surface-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-sm)',
        padding: 'var(--space-6)',
        ...style,
      }}
    >
      {(title || action) && (
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
          {title ? (
            <h2
              id={titleId}
              style={{
                fontFamily: 'var(--font-ui)',
                fontSize: 'var(--text-xl)',
                fontWeight: 'var(--weight-bold)',
                color: 'var(--text-strong)',
              }}
            >
              {title}
            </h2>
          ) : (
            <span />
          )}
          {action}
        </header>
      )}
      {children}
    </section>
  )
}
