import * as React from 'react'
import { MoneyAmount } from './MoneyAmount'

export interface StatCardProps {
  /** Short question-style label. */
  label: string
  /** When `money`, an integer piastres value; otherwise a plain number or string. */
  value: number | string
  /** Render value via MoneyAmount (currency + tabular). */
  money?: boolean
  /** Tints the number: in = green, out = red. */
  tone?: 'neutral' | 'in' | 'out'
  /** Optional sub-line beneath the number. */
  sub?: React.ReactNode
  icon?: React.ReactNode
  style?: React.CSSProperties
}

export function StatCard({
  label,
  value,
  money = false,
  tone = 'neutral',
  sub = null,
  icon = null,
  style = {},
}: StatCardProps): React.JSX.Element {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        background: 'var(--surface-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-sm)',
        padding: '18px 20px',
        ...style,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {icon && (
          <span
            style={{ display: 'inline-flex', width: 18, height: 18, color: 'var(--text-subtle)' }}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
        <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
          {label}
        </span>
      </div>
      {money ? (
        <MoneyAmount value={Number(value)} tone={tone} size="lg" />
      ) : (
        <span
          style={{
            fontFamily: 'var(--font-number)',
            fontVariantNumeric: 'tabular-nums lining-nums',
            direction: 'ltr',
            textAlign: 'right',
            fontSize: 'var(--text-2xl)',
            fontWeight: 700,
            color: tone === 'in' ? 'var(--money-in)' : tone === 'out' ? 'var(--money-out)' : 'var(--text-strong)',
            lineHeight: 1.1,
          }}
        >
          {value}
        </span>
      )}
      {sub && (
        <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-xs)', color: 'var(--text-subtle)' }}>
          {sub}
        </span>
      )}
    </div>
  )
}
