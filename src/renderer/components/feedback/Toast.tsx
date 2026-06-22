import * as React from 'react'
import { t } from '../../i18n'

export interface ToastProps {
  title?: React.ReactNode
  message?: React.ReactNode
  /** Semantic tone — success/warn/danger/info. */
  tone?: 'success' | 'warn' | 'danger' | 'info'
  icon?: React.ReactNode
  onClose?: () => void
  /** Optional inline action node (e.g. a ghost Button). */
  action?: React.ReactNode
  style?: React.CSSProperties
}

interface ToastTone {
  bar: string
  icon: string
  wash: string
}

const TOAST_TONES: Record<NonNullable<ToastProps['tone']>, ToastTone> = {
  success: { bar: 'var(--money-in-solid)', icon: 'var(--money-in)', wash: 'var(--money-in-wash)' },
  warn: { bar: 'var(--warn-solid)', icon: 'var(--warn)', wash: 'var(--warn-wash)' },
  danger: { bar: 'var(--money-out-solid)', icon: 'var(--money-out)', wash: 'var(--money-out-wash)' },
  info: { bar: 'var(--brand)', icon: 'var(--brand)', wash: 'var(--brand-wash)' },
}

export function Toast({
  title,
  message,
  tone = 'info',
  icon = null,
  onClose,
  action = null,
  style = {},
}: ToastProps): React.JSX.Element {
  const tn = TOAST_TONES[tone]
  return (
    <div
      role="status"
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '12px',
        width: '380px',
        maxWidth: '100%',
        background: 'var(--surface-card)',
        borderRadius: 'var(--radius-md)',
        boxShadow: 'var(--shadow-lg)',
        borderInlineStart: `4px solid ${tn.bar}`,
        padding: '14px 16px',
        ...style,
      }}
    >
      <span
        style={{ display: 'inline-flex', width: 24, height: 24, color: tn.icon, flex: 'none', marginTop: 1 }}
        aria-hidden="true"
      >
        {icon || (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16.5h.01" />
          </svg>
        )}
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        {title && (
          <div
            style={{
              fontFamily: 'var(--font-ui)',
              fontSize: 'var(--text-md)',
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
              fontSize: 'var(--text-sm)',
              color: 'var(--text-muted)',
              marginTop: title ? 2 : 0,
              lineHeight: 1.5,
            }}
          >
            {message}
          </div>
        )}
        {action && <div style={{ marginTop: 10 }}>{action}</div>}
      </div>
      {onClose && (
        <button
          onClick={onClose}
          aria-label={t('components.toast.close')}
          style={{
            flex: 'none',
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            color: 'var(--text-subtle)',
            padding: 2,
            display: 'inline-flex',
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  )
}
