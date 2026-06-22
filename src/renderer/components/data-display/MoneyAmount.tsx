import * as React from 'react'
import { formatMoney, t } from '../../i18n'

export interface MoneyAmountProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'style'> {
  /** Money value in integer piastres. */
  value: number
  tone?: 'neutral' | 'in' | 'out' | 'muted' | 'onBrand'
  size?: 'sm' | 'md' | 'lg' | 'xl'
  /** Show an explicit +/− sign. */
  showSign?: boolean
  /** Currency suffix. Pass an empty string to hide. */
  currency?: string
  weight?: number
  style?: React.CSSProperties
}

const SIZES: Record<NonNullable<MoneyAmountProps['size']>, string> = {
  sm: 'var(--text-sm)',
  md: 'var(--text-lg)',
  lg: 'var(--text-2xl)',
  xl: 'var(--text-4xl)',
}

const COLORS: Record<NonNullable<MoneyAmountProps['tone']>, string> = {
  neutral: 'var(--text-strong)',
  in: 'var(--money-in)',
  out: 'var(--money-out)',
  muted: 'var(--text-muted)',
  onBrand: 'var(--text-on-brand)',
}

export function MoneyAmount({
  value,
  tone = 'neutral',
  size = 'md',
  showSign = false,
  currency,
  weight = 700,
  style = {},
  ...rest
}: MoneyAmountProps): React.JSX.Element {
  const suffix = currency ?? t('components.currencySuffix')
  const formatted = formatMoney(Math.abs(value), { currency: false })
  const sign = showSign ? (value >= 0 ? '+ ' : '− ') : value < 0 ? '− ' : ''

  return (
    <span
      style={{
        fontFamily: 'var(--font-number)',
        fontVariantNumeric: 'tabular-nums lining-nums',
        fontSize: SIZES[size],
        fontWeight: weight,
        color: COLORS[tone],
        direction: 'ltr',
        unicodeBidi: 'isolate',
        whiteSpace: 'nowrap',
        lineHeight: 1.1,
        ...style,
      }}
      {...rest}
    >
      {sign}
      {formatted}
      {suffix ? (
        <span
          style={{
            fontFamily: 'var(--font-ui)',
            fontSize: '0.62em',
            fontWeight: 600,
            marginInlineStart: '0.35em',
            opacity: 0.85,
          }}
        >
          {suffix}
        </span>
      ) : null}
    </span>
  )
}
