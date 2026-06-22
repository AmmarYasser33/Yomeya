import * as React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { MoneyAmount } from '../data-display/MoneyAmount'
import { Button } from '../buttons/Button'
import { formatMoney, parseMoney, t } from '../../i18n'
import { cn } from '../../lib/cn'

export interface PaymentModalProps {
  /** Amount due in integer piastres. */
  total: number
  open?: boolean
  /** Called with { received, change } (both piastres) when confirmed — only if enough. */
  onConfirm?: (result: { received: number; change: number }) => void
  onClose?: () => void
  style?: React.CSSProperties
}

/** Cash note denominations in piastres: 50 / 100 / 200 / 500 pounds. */
const NOTES_PIASTRES = [5000, 10000, 20000, 50000]
/** Round up to the nearest 50 pounds. */
const ROUND_STEP = 5000

const srOnly: React.CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
}

export function PaymentModal({
  total = 0,
  open = true,
  onConfirm,
  onClose,
  style = {},
}: PaymentModalProps): React.JSX.Element {
  const [received, setReceived] = React.useState('')

  // Empty = the customer paid exactly — Enter closes the sale immediately.
  const exact = received.trim() === ''
  const receivedPiastres = exact ? total : parseMoney(received)
  const change = receivedPiastres - total
  const enough = receivedPiastres >= total
  const confirm = () => {
    if (enough && onConfirm) onConfirm({ received: receivedPiastres, change })
  }

  const quick = React.useMemo(() => {
    const opts = new Set<number>([total])
    NOTES_PIASTRES.forEach((note) => {
      if (note >= total) opts.add(note)
    })
    opts.add(Math.ceil(total / ROUND_STEP) * ROUND_STEP)
    return [...opts]
      .filter((v) => v > 0)
      .sort((a, b) => a - b)
      .slice(0, 4)
  }, [total])

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose?.()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(28,22,12,0.42)',
            zIndex: 50,
          }}
        />
        <Dialog.Content
          className={cn('yomeya-payment-modal')}
          onOpenAutoFocus={(e) => e.preventDefault()}
          style={{
            position: 'fixed',
            top: '50%',
            insetInlineStart: '50%',
            transform: 'translate(-50%, -50%)',
            width: 460,
            maxWidth: '92vw',
            background: 'var(--surface-card)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-modal)',
            overflow: 'hidden',
            zIndex: 51,
            ...style,
          }}
        >
          <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid var(--border-subtle)' }}>
            <Dialog.Title
              style={{
                fontFamily: 'var(--font-ui)',
                fontSize: 'var(--text-2xl)',
                fontWeight: 'var(--weight-bold)',
                color: 'var(--text-strong)',
                margin: 0,
              }}
            >
              {t('components.paymentModal.title')}
            </Dialog.Title>
            <Dialog.Description style={srOnly}>{t('components.paymentModal.hint')}</Dialog.Description>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
              <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-md)', color: 'var(--text-muted)' }}>
                {t('components.paymentModal.due')}
              </span>
              <MoneyAmount value={total} size="md" weight={700} />
            </div>
          </div>

          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                height: 64,
                padding: '0 18px',
                background: 'var(--surface-raised)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-inset)',
              }}
            >
              <span style={{ fontFamily: 'var(--font-ui)', color: 'var(--text-muted)' }}>
                {t('components.paymentModal.received')}
              </span>
              <input
                autoFocus
                inputMode="decimal"
                value={received}
                onChange={(e) => setReceived(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') confirm()
                }}
                placeholder={formatMoney(total, { currency: false })}
                style={{
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  textAlign: 'left',
                  direction: 'ltr',
                  width: 180,
                  fontFamily: 'var(--font-number)',
                  fontVariantNumeric: 'tabular-nums lining-nums',
                  fontSize: 'var(--text-2xl)',
                  fontWeight: 800,
                  color: 'var(--text-strong)',
                }}
              />
            </div>
            <span
              style={{
                fontFamily: 'var(--font-ui)',
                fontSize: 'var(--text-xs)',
                color: 'var(--text-subtle)',
                marginTop: -8,
              }}
            >
              {t('components.paymentModal.hint')}
            </span>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {quick.map((v) => (
                <button
                  key={v}
                  onClick={() => setReceived(formatMoney(v, { currency: false }).replace(/,/g, ''))}
                  style={{
                    height: 44,
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--surface-card)',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-number)',
                    fontVariantNumeric: 'tabular-nums lining-nums',
                    fontSize: 'var(--text-md)',
                    fontWeight: 700,
                    color: 'var(--text-body)',
                  }}
                >
                  {formatMoney(v, { currency: false })}
                </button>
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 18px',
                borderRadius: 'var(--radius-md)',
                background: enough ? 'var(--money-in-wash)' : 'var(--money-out-wash)',
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-ui)',
                  fontSize: 'var(--text-lg)',
                  fontWeight: 700,
                  color: enough ? 'var(--money-in)' : 'var(--money-out)',
                }}
              >
                {exact
                  ? t('components.paymentModal.exact')
                  : enough
                    ? t('components.paymentModal.change')
                    : t('components.paymentModal.short')}
              </span>
              <MoneyAmount value={Math.abs(change)} tone={enough ? 'in' : 'out'} size="lg" />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, padding: '0 24px 22px' }}>
            <Button variant="secondary" size="lg" onClick={onClose} style={{ flex: 1 }}>
              {t('components.paymentModal.back')}
            </Button>
            <Button variant="success" size="lg" fKey="Enter" disabled={!enough} onClick={confirm} style={{ flex: 2 }}>
              {t('components.paymentModal.confirm')}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
