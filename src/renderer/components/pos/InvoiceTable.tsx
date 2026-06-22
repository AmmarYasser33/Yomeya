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
  style?: React.CSSProperties
}

const GRID = '56px 1fr 96px 132px 148px'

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
            <span style={{ ...cell, ...num, fontWeight: 600 }}>{r.qty}</span>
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
