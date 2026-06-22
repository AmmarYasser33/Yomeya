import * as React from 'react'
import { MoneyAmount } from '../data-display/MoneyAmount'
import { t } from '../../i18n'

export interface TotalPanelProps {
  /** Invoice total in integer piastres. */
  total: number
  itemCount?: number
  /** Invoice-level discount in piastres; shown only when > 0. */
  discount?: number
  style?: React.CSSProperties
}

export function TotalPanel({
  total = 0,
  itemCount = 0,
  discount = 0,
  style = {},
}: TotalPanelProps): React.JSX.Element {
  return (
    <div
      style={{
        background: 'var(--brand)',
        borderRadius: 'var(--radius-lg)',
        padding: '20px 26px',
        color: 'var(--text-on-brand)',
        boxShadow: 'var(--shadow-md)',
        ...style,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-md)', opacity: 0.82 }}>
          {t('components.totalPanel.itemCount')}:{' '}
          <span style={{ fontFamily: 'var(--font-number)', fontWeight: 700 }}>{itemCount}</span>
        </span>
        {discount > 0 && (
          <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-md)', opacity: 0.82 }}>
            {t('components.totalPanel.discount')}: <MoneyAmount value={discount} tone="onBrand" size="sm" weight={700} />
          </span>
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-xl)', fontWeight: 'var(--weight-bold)' }}>
          {t('components.totalPanel.total')}
        </span>
        <MoneyAmount value={total} tone="onBrand" size="xl" weight={800} />
      </div>
    </div>
  )
}
