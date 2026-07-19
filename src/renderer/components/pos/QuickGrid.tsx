import * as React from 'react'
import { formatMoney, t } from '../../i18n'

export interface QuickItem {
  /** Catalog item id — lets a grid tap add a real item line (merges with search/barcode, deducts stock). */
  itemId?: number
  name: string
  /** Price in integer piastres. */
  price: number
  /** Unit cost in integer piastres — carried onto the sale line for the below-cost warning; not rendered here. */
  costAvg?: number
}

export interface QuickGridProps {
  items: QuickItem[]
  /** Columns in the grid (default 2). */
  columns?: number
  onPick?: (item: QuickItem) => void
  style?: React.CSSProperties
}

export function QuickGrid({ items = [], columns = 2, onPick, style = {} }: QuickGridProps): React.JSX.Element {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        gap: '10px',
        ...style,
      }}
    >
      {items.map((it, i) => (
        <QuickTile key={i} item={it} onPick={onPick} />
      ))}
    </div>
  )
}

interface QuickTileProps {
  item: QuickItem
  onPick?: (item: QuickItem) => void
}

function QuickTile({ item, onPick }: QuickTileProps): React.JSX.Element {
  const [hover, setHover] = React.useState(false)
  return (
    <button
      title={item.name}
      onClick={() => onPick && onPick(item)}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'stretch',
        textAlign: 'start',
        minHeight: 'var(--control-xl)',
        minWidth: 0,
        gap: '8px',
        padding: '12px 14px',
        background: hover ? 'var(--brand-wash)' : 'var(--surface-card)',
        border: `1px solid ${hover ? 'var(--indigo-200)' : 'var(--border-subtle)'}`,
        borderRadius: 'var(--radius-md)',
        cursor: 'pointer',
        boxShadow: 'var(--shadow-xs)',
        transition: 'background var(--duration-fast), border-color var(--duration-fast)',
      }}
    >
      <span
        style={{
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-md)',
          fontWeight: 'var(--weight-semibold)',
          color: 'var(--text-strong)',
          lineHeight: 1.3,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {item.name}
      </span>
      <span
        style={{
          fontFamily: 'var(--font-number)',
          fontVariantNumeric: 'tabular-nums lining-nums',
          direction: 'ltr',
          textAlign: 'right',
          fontSize: 'var(--text-md)',
          fontWeight: 700,
          color: 'var(--brand)',
        }}
      >
        {formatMoney(item.price || 0, { currency: false })}
        <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.7em', marginInlineStart: 4, opacity: 0.8 }}>
          {t('components.currencySuffix')}
        </span>
      </span>
    </button>
  )
}
