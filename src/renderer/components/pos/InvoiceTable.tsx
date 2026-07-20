import * as React from 'react'
import { formatMoney, parseMoney, t } from '../../i18n'

export interface InvoiceRow {
  name: string
  qty: number
  /** Unit price in integer piastres. */
  price: number
  /** Optional inline note, e.g. a variant or a quick-sale marker. */
  note?: string
  /** Line unit cost in integer piastres, when known — drives the below-cost warning. */
  costAvg?: number
}

export interface InvoiceTableProps {
  rows: InvoiceRow[]
  /** Index of the highlighted current row. */
  activeIndex?: number
  onRowClick?: (index: number) => void
  /** When given, each row shows a −/+ qty stepper; called with (rowIndex, ±1). */
  onQtyChange?: (index: number, delta: number) => void
  /** When given, a row's price becomes tap-to-edit; called with (rowIndex, newUnitPrice). */
  onPriceChange?: (index: number, price: number) => void
  style?: React.CSSProperties
}

const GRID = '56px 1fr 140px 132px 148px'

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
        width: 40,
        height: 40,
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
  onPriceChange,
  style = {},
}: InvoiceTableProps): React.JSX.Element {
  const [editIndex, setEditIndex] = React.useState<number | null>(null)
  const [editRaw, setEditRaw] = React.useState('')
  // Guards against a real-browser quirk (unreproducible in jsdom): onBlur can fire when the
  // input unmounts after Escape, which would otherwise silently commit the cancelled edit.
  const cancelRef = React.useRef(false)

  function commit(i: number) {
    if (cancelRef.current) {
      cancelRef.current = false
      return
    }
    const v = parseMoney(editRaw)
    onPriceChange?.(i, v)
    setEditIndex(null)
  }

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
        const belowCost = r.costAvg != null && r.costAvg > 0 && r.price < r.costAvg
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
            <div
              style={{
                ...cell,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                overflow: 'hidden',
              }}
            >
              <span
                style={{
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
              {belowCost && (
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--warn)' }}>{t('pos.belowCost')}</span>
              )}
            </div>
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
            {onPriceChange && editIndex === i ? (
              <input
                type="text"
                inputMode="decimal"
                autoFocus
                value={editRaw}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setEditRaw(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    commit(i)
                  } else if (e.key === 'Escape') {
                    // Cancel WITHOUT committing. stopImmediatePropagation is required: a global window
                    // Escape listener cancels the whole sale, and React's preventDefault alone cannot
                    // stop a listener registered outside React.
                    e.preventDefault()
                    e.stopPropagation()
                    e.nativeEvent.stopImmediatePropagation()
                    cancelRef.current = true
                    setEditIndex(null)
                  }
                }}
                onBlur={() => commit(i)}
                style={{
                  ...cell,
                  ...num,
                  width: '100%',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-card)',
                }}
              />
            ) : onPriceChange ? (
              <button
                type="button"
                aria-label={t('components.invoiceTable.price')}
                onClick={(e) => {
                  e.stopPropagation()
                  cancelRef.current = false
                  setEditIndex(i)
                  setEditRaw(formatMoney(r.price || 0, { currency: false }).replace(/,/g, ''))
                }}
                style={{
                  ...cell,
                  ...num,
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                }}
              >
                {formatMoney(r.price || 0, { currency: false })}
              </button>
            ) : (
              <span style={{ ...cell, ...num }}>{formatMoney(r.price || 0, { currency: false })}</span>
            )}
            <span style={{ ...cell, ...num, fontWeight: 700, color: 'var(--text-strong)' }}>
              {formatMoney(lineTotal, { currency: false })}
            </span>
          </div>
        )
      })}
    </div>
  )
}
