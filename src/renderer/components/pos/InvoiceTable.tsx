import * as React from 'react'
import { formatMoney, t } from '../../i18n'

export interface InvoiceRow {
  name: string
  qty: number
  /** Unit price in integer piastres. */
  price: number
  /** Optional inline note, e.g. a variant or a quick-sale marker. */
  note?: string
}

export interface InvoiceTableProps {
  rows: InvoiceRow[]
  /** Index of the highlighted current row. */
  activeIndex?: number
  onRowClick?: (index: number) => void
  /** When given, each row shows a −/+ qty stepper; called with (rowIndex, ±1). */
  onQtyChange?: (index: number, delta: number) => void
  style?: React.CSSProperties
}

const GRID = '56px 1fr 128px 132px 148px'

function StepButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: (e: React.MouseEvent) => void
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      style={{
        width: 26,
        height: 26,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border-default)',
        background: 'var(--surface-card)',
        color: 'var(--text-body)',
        fontFamily: 'var(--font-number)',
        fontSize: 'var(--text-lg)',
        fontWeight: 700,
        lineHeight: 1,
        cursor: 'pointer',
      }}
    >
      {children}
    </button>
  )
}

const cell: React.CSSProperties = {
  padding: '0 14px',
  fontFamily: 'var(--font-ui)',
  fontSize: 'var(--text-md)',
  color: 'var(--text-body)',
}

const num: React.CSSProperties = {
  fontFamily: 'var(--font-number)',
  fontVariantNumeric: 'tabular-nums lining-nums',
  direction: 'ltr',
  textAlign: 'center',
}

export function InvoiceTable({
  rows = [],
  activeIndex = 0,
  onRowClick,
  onQtyChange,
  style = {},
}: InvoiceTableProps): React.JSX.Element {
  const th: React.CSSProperties = {
    ...cell,
    fontSize: 'var(--text-sm)',
    fontWeight: 'var(--weight-bold)',
    color: 'var(--text-muted)',
    height: 44,
    display: 'flex',
    alignItems: 'center',
  }
  return (
    <div
      style={{
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        background: 'var(--surface-card)',
        ...style,
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: GRID,
          background: 'var(--surface-sunken)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <span style={{ ...th, justifyContent: 'center' }}>{t('components.invoiceTable.index')}</span>
        <span style={th}>{t('components.invoiceTable.item')}</span>
        <span style={{ ...th, justifyContent: 'center' }}>{t('components.invoiceTable.qty')}</span>
        <span style={{ ...th, justifyContent: 'center' }}>{t('components.invoiceTable.price')}</span>
        <span style={{ ...th, justifyContent: 'center' }}>{t('components.invoiceTable.total')}</span>
      </div>
      {rows.map((r, i) => {
        const active = i === activeIndex
        const lineTotal = (r.qty || 0) * (r.price || 0)
        return (
          <div
            key={i}
            onClick={() => onRowClick && onRowClick(i)}
            style={{
              display: 'grid',
              gridTemplateColumns: GRID,
              alignItems: 'center',
              height: 56,
              cursor: onRowClick ? 'pointer' : 'default',
              background: active ? 'var(--row-active)' : i % 2 ? 'var(--row-stripe)' : 'var(--surface-card)',
              boxShadow: active ? 'inset 3px 0 0 0 var(--brand)' : 'none',
              borderBottom: i < rows.length - 1 ? '1px solid var(--border-subtle)' : 'none',
            }}
          >
            <span style={{ ...cell, ...num, color: 'var(--text-subtle)' }}>{i + 1}</span>
            <span
              style={{
                ...cell,
                fontWeight: active ? 'var(--weight-semibold)' : 'var(--weight-regular)',
                color: 'var(--text-strong)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {r.name}
              {r.note && (
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-subtle)', marginInlineStart: 8 }}>
                  {r.note}
                </span>
              )}
            </span>
            {onQtyChange ? (
              <div style={{ ...cell, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '0 8px' }}>
                <StepButton
                  label={t('components.invoiceTable.decrease')}
                  onClick={(e) => { e.stopPropagation(); onQtyChange(i, -1) }}
                >
                  −
                </StepButton>
                <span style={{ ...num, minWidth: 22, fontWeight: 600 }}>{r.qty}</span>
                <StepButton
                  label={t('components.invoiceTable.increase')}
                  onClick={(e) => { e.stopPropagation(); onQtyChange(i, 1) }}
                >
                  +
                </StepButton>
              </div>
            ) : (
              <span style={{ ...cell, ...num, fontWeight: 600 }}>{r.qty}</span>
            )}
            <span style={{ ...cell, ...num }}>{formatMoney(r.price || 0, { currency: false })}</span>
            <span style={{ ...cell, ...num, fontWeight: 700, color: 'var(--text-strong)' }}>
              {formatMoney(lineTotal, { currency: false })}
            </span>
          </div>
        )
      })}
    </div>
  )
}
