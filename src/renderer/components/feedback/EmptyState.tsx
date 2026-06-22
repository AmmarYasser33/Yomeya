import * as React from 'react'

export interface EmptyStateProps {
  icon?: React.ReactNode
  title?: React.ReactNode
  message?: React.ReactNode
  /** A single primary action node. */
  action?: React.ReactNode
  style?: React.CSSProperties
}

export function EmptyState({
  icon = null,
  title,
  message,
  action = null,
  style = {},
}: EmptyStateProps): React.JSX.Element {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: '14px',
        padding: '48px 32px',
        ...style,
      }}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 72,
          height: 72,
          borderRadius: 'var(--radius-full)',
          background: 'var(--brand-wash)',
          color: 'var(--brand)',
        }}
        aria-hidden="true"
      >
        <span style={{ width: 34, height: 34, display: 'inline-flex' }}>
          {icon || (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 5a2 2 0 0 1 2-2h9l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" />
              <path d="M14 3v6h6" />
            </svg>
          )}
        </span>
      </span>
      {title && (
        <div
          style={{
            fontFamily: 'var(--font-ui)',
            fontSize: 'var(--text-xl)',
            fontWeight: 'var(--weight-bold)',
            color: 'var(--text-strong)',
          }}
        >
          {title}
        </div>
      )}
      {message && (
        <div
          style={{
            fontFamily: 'var(--font-ui)',
            fontSize: 'var(--text-md)',
            color: 'var(--text-muted)',
            maxWidth: 420,
            lineHeight: 1.6,
          }}
        >
          {message}
        </div>
      )}
      {action && <div style={{ marginTop: 6 }}>{action}</div>}
    </div>
  )
}
