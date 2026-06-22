import * as React from 'react'
import { t } from '../../i18n'

export interface BadgeProps {
  children: React.ReactNode
  tone?: 'neutral' | 'brand' | 'success' | 'warn' | 'danger'
  /** Filled (higher-emphasis) variant. */
  solid?: boolean
  icon?: React.ReactNode
  style?: React.CSSProperties
}

interface BadgeTone {
  bg: string
  fg: string
  border: string
}

const BADGE_TONES: Record<NonNullable<BadgeProps['tone']>, BadgeTone> = {
  neutral: { bg: 'var(--paper-200)', fg: 'var(--text-body)', border: 'var(--border-default)' },
  brand: { bg: 'var(--brand-tint)', fg: 'var(--brand)', border: 'var(--indigo-200)' },
  success: { bg: 'var(--money-in-tint)', fg: 'var(--money-in)', border: 'var(--money-in-border)' },
  warn: { bg: 'var(--warn-tint)', fg: 'var(--warn)', border: 'var(--warn-border)' },
  danger: { bg: 'var(--money-out-tint)', fg: 'var(--money-out)', border: 'var(--money-out-border)' },
}

export function Badge({
  children,
  tone = 'neutral',
  solid = false,
  icon = null,
  style = {},
  ...rest
}: BadgeProps): React.JSX.Element {
  const tn = BADGE_TONES[tone]
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        fontFamily: 'var(--font-ui)',
        fontSize: 'var(--text-2xs)',
        fontWeight: 'var(--weight-bold)',
        lineHeight: 1,
        padding: '5px 11px',
        borderRadius: 'var(--radius-full)',
        background: solid ? tn.fg : tn.bg,
        color: solid ? '#fff' : tn.fg,
        border: `1px solid ${solid ? 'transparent' : tn.border}`,
        whiteSpace: 'nowrap',
        ...style,
      }}
      {...rest}
    >
      {icon && (
        <span style={{ display: 'inline-flex', width: 14, height: 14 }} aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </span>
  )
}

export interface DebtAgeBadgeProps {
  days: number
  style?: React.CSSProperties
}

/**
 * Debt-aging badge — given the age in days, picks the right tone and copy.
 * 0–7 calm, 8–30 amber, >30 red (overdue).
 */
export function DebtAgeBadge({ days, style = {} }: DebtAgeBadgeProps): React.JSX.Element {
  const day = t('components.debtAge.day')
  let tone: BadgeProps['tone'] = 'neutral'
  let label = `${days} ${day}`
  if (days > 30) {
    tone = 'danger'
    label = `${t('components.debtAge.overdue')} ${days} ${day}`
  } else if (days > 7) {
    tone = 'warn'
  }
  return (
    <Badge tone={tone} style={style}>
      {label}
    </Badge>
  )
}
