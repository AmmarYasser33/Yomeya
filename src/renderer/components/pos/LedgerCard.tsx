import * as React from 'react'
import { MoneyAmount } from '../data-display/MoneyAmount'
import { Badge, DebtAgeBadge } from '../data-display/Badge'
import { Button } from '../buttons/Button'
import { t } from '../../i18n'

export interface LedgerCardProps {
  name: string
  /** Outstanding balance in piastres; 0 or less = settled. */
  balance: number
  /** customer = money owed to the shop (collect); supplier = money the shop owes (pay). */
  type?: 'customer' | 'supplier'
  /** Debt age in days — drives the aging badge for customers. */
  ageDays?: number
  phone?: string
  /** Small note line, e.g. last activity. */
  lastNote?: React.ReactNode
  onAction?: () => void
  /** Click the whole card to open the statement. */
  onClick?: () => void
  style?: React.CSSProperties
}

export function LedgerCard({
  name,
  balance = 0,
  type = 'customer',
  ageDays = 0,
  phone,
  lastNote,
  onAction,
  onClick,
  style = {},
}: LedgerCardProps): React.JSX.Element {
  const isCustomer = type === 'customer'
  const relation = isCustomer ? t('components.ledgerCard.relationCustomer') : t('components.ledgerCard.relationSupplier')
  const actionLabel = isCustomer ? t('components.ledgerCard.collect') : t('components.ledgerCard.pay')
  const settled = balance <= 0

  return (
    <div
      onClick={onClick}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        background: 'var(--surface-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-sm)',
        padding: '18px 20px',
        width: '100%',
        boxSizing: 'border-box',
        cursor: onClick ? 'pointer' : undefined,
        ...style,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 46,
            height: 46,
            borderRadius: 'var(--radius-full)',
            background: 'var(--brand-tint)',
            color: 'var(--brand)',
            fontFamily: 'var(--font-ui)',
            fontSize: 'var(--text-lg)',
            fontWeight: 700,
            flex: 'none',
          }}
        >
          {String(name || '?').trim().charAt(0)}
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontFamily: 'var(--font-ui)',
              fontSize: 'var(--text-lg)',
              fontWeight: 'var(--weight-bold)',
              color: 'var(--text-strong)',
            }}
          >
            {name}
          </div>
          {phone && (
            <div
              style={{
                fontFamily: 'var(--font-number)',
                direction: 'ltr',
                textAlign: 'right',
                fontSize: 'var(--text-sm)',
                color: 'var(--text-subtle)',
              }}
            >
              {phone}
            </div>
          )}
        </div>
        {settled ? (
          <Badge tone="success">{t('components.ledgerCard.settled')}</Badge>
        ) : isCustomer && ageDays > 0 ? (
          <DebtAgeBadge days={ageDays} />
        ) : null}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          paddingTop: 4,
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
            {relation} {name}
          </span>
          <MoneyAmount value={balance} tone={settled ? 'in' : 'out'} size="lg" />
        </div>
        {!settled && (
          <Button
            variant={isCustomer ? 'success' : 'primary'}
            size="sm"
            onClick={(e) => { e.stopPropagation(); onAction?.() }}
          >
            {actionLabel}
          </Button>
        )}
      </div>
      {lastNote && (
        <div style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-xs)', color: 'var(--text-subtle)' }}>
          {lastNote}
        </div>
      )}
    </div>
  )
}
