import * as React from 'react'
import { t } from '../i18n'

export function GateShell({ children, maxWidth = 440, role, ariaLabel, ariaLabelledBy }: {
  children: React.ReactNode
  maxWidth?: number
  role?: string
  ariaLabel?: string
  ariaLabelledBy?: string
}): React.JSX.Element {
  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--space-6)',
        background: 'var(--surface-brand)',
        color: 'var(--text-on-brand)',
        fontFamily: 'var(--font-ui)',
        padding: 'var(--space-6)',
        boxSizing: 'border-box',
      }}
    >
      {/* wordmark chip — translucent-white pill on the brand surface */}
      <div
        style={{
          padding: 'var(--space-2) var(--space-5)',
          borderRadius: 'var(--radius-full)',
          background: 'rgba(255,255,255,0.08)',
          border: '1px solid rgba(255,255,255,0.2)',
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--weight-bold)',
          color: 'var(--text-on-brand)',
        }}
      >
        {t('app.wordmark')}
      </div>
      {/* white card holding the state content in normal ink tokens */}
      <div
        role={role}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        style={{
          width: '100%',
          maxWidth,
          background: 'var(--surface-card)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-lg)',
          padding: 'var(--space-6)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-5)',
          boxSizing: 'border-box',
        }}
      >
        {children}
      </div>
    </div>
  )
}
