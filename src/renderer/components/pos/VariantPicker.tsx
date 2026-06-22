import * as React from 'react'
import { t } from '../../i18n'

export interface VariantColor {
  name: string
  /** Optional CSS color for the swatch dot. */
  swatch?: string
}

export interface VariantPickerProps {
  sizes: string[]
  colors: VariantColor[]
  /** Stock keyed by `${size}|${color}`. Missing = 0 (out). */
  stock: Record<string, number>
  /** At or below this count, the cell shows amber (low). Default 2. */
  lowAt?: number
  onPick?: (size: string, color: string) => void
  style?: React.CSSProperties
}

const head: React.CSSProperties = {
  fontFamily: 'var(--font-ui)',
  fontSize: 'var(--text-sm)',
  fontWeight: 'var(--weight-bold)',
  color: 'var(--text-muted)',
  textAlign: 'center',
  padding: '8px 6px',
}

export function VariantPicker({
  sizes = [],
  colors = [],
  stock = {},
  lowAt = 2,
  onPick,
  style = {},
}: VariantPickerProps): React.JSX.Element {
  return (
    <div
      style={{
        display: 'inline-block',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        background: 'var(--surface-card)',
        ...style,
      }}
    >
      <table style={{ borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: 'var(--surface-sunken)' }}>
            <th style={{ ...head, borderInlineEnd: '1px solid var(--border-subtle)' }}>
              {t('components.variantPicker.header')}
            </th>
            {colors.map((c) => (
              <th key={c.name} style={head}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  {c.swatch && (
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        background: c.swatch,
                        border: '1px solid rgba(0,0,0,0.15)',
                      }}
                    />
                  )}
                  {c.name}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sizes.map((sz) => (
            <tr key={sz}>
              <td
                style={{
                  ...head,
                  background: 'var(--surface-sunken)',
                  borderInlineEnd: '1px solid var(--border-subtle)',
                  borderTop: '1px solid var(--border-subtle)',
                }}
              >
                {sz}
              </td>
              {colors.map((c) => {
                const qty = stock[`${sz}|${c.name}`] ?? 0
                const out = qty <= 0
                const low = !out && qty <= lowAt
                return (
                  <td
                    key={c.name}
                    style={{
                      borderTop: '1px solid var(--border-subtle)',
                      borderInlineStart: '1px solid var(--border-subtle)',
                      padding: 0,
                    }}
                  >
                    <Cell qty={qty} out={out} low={low} onPick={() => !out && onPick && onPick(sz, c.name)} />
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

interface CellProps {
  qty: number
  out: boolean
  low: boolean
  onPick: () => void
}

function Cell({ qty, out, low, onPick }: CellProps): React.JSX.Element {
  const [hover, setHover] = React.useState(false)
  return (
    <button
      disabled={out}
      onClick={onPick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: 76,
        height: 56,
        border: 'none',
        cursor: out ? 'not-allowed' : 'pointer',
        background: out
          ? 'var(--paper-200)'
          : low
            ? 'var(--warn-wash)'
            : hover
              ? 'var(--brand-wash)'
              : 'var(--surface-card)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
      }}
    >
      <span
        style={{
          fontFamily: 'var(--font-number)',
          fontVariantNumeric: 'tabular-nums lining-nums',
          fontSize: 'var(--text-lg)',
          fontWeight: 700,
          color: out ? 'var(--text-disabled)' : low ? 'var(--warn)' : 'var(--text-strong)',
        }}
      >
        {out ? '—' : qty}
      </span>
      <span style={{ fontFamily: 'var(--font-ui)', fontSize: 11, color: out ? 'var(--text-disabled)' : 'var(--text-subtle)' }}>
        {out ? t('components.variantPicker.out') : t('components.variantPicker.unit')}
      </span>
    </button>
  )
}
