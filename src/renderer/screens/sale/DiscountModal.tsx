import * as React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { discountAmount } from '../../../main/lib/sale-math'
import { formatMoney, parseMoney, t } from '../../i18n'
import { Button, Input, MoneyAmount } from '../../components'

export interface DiscountModalProps {
  open: boolean
  /** Invoice subtotal in integer piastres — the base the preview clamps against. */
  subtotal: number
  kind?: 'amount' | 'percent'
  value: number
  onApply: (kind: 'amount' | 'percent', value: number) => void
  onClear: () => void
  onClose: () => void
}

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

export function DiscountModal({
  open,
  subtotal,
  kind,
  value,
  onApply,
  onClear,
  onClose,
}: DiscountModalProps): React.JSX.Element {
  const [mode, setMode] = React.useState<'amount' | 'percent'>('percent')
  const [raw, setRaw] = React.useState('')

  // Re-seed each time the modal opens: mode from the active discount (default percent); the value
  // only when the active kind matches the mode (percent shows the integer; amount shows pounds).
  React.useEffect(() => {
    if (!open) return
    const k = kind ?? 'percent'
    setMode(k)
    setRaw(
      value > 0 && kind === k
        ? k === 'percent'
          ? String(value)
          : formatMoney(value, { currency: false }).replace(/,/g, '')
        : '',
    )
  }, [open, kind, value])

  const isPercent = mode === 'percent'
  const percentInt = Number.parseInt(raw, 10) // percent is an integer 1..100
  const amountPiastres = raw ? parseMoney(raw) : 0 // قرش — never parseFloat
  const validPercent = Number.isFinite(percentInt) && percentInt >= 1 && percentInt <= 100
  const enteredValue = isPercent ? percentInt : amountPiastres
  const valid = isPercent ? validPercent : amountPiastres > 0
  const preview = valid ? discountAmount(subtotal, mode, enteredValue) : 0
  const newTotal = subtotal - preview
  const hasActiveDiscount = value > 0

  function switchMode(next: 'amount' | 'percent') {
    setMode(next)
    setRaw('') // a percent value must never leak into an amount field, and vice versa
  }

  function apply() {
    if (!valid) return
    onApply(mode, enteredValue)
    onClose()
  }

  function clearDiscount() {
    onClear()
    onClose()
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay
          style={{
            position: 'fixed',
            inset: 0,
            background: 'var(--overlay-scrim)',
            zIndex: 50,
          }}
        />
        <Dialog.Content
          onOpenAutoFocus={(e) => e.preventDefault()}
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: 420,
            maxWidth: '92vw',
            background: 'var(--surface-card)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-modal)',
            overflow: 'hidden',
            zIndex: 51,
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
              {t('pos.discountTitle')}
            </Dialog.Title>
            <Dialog.Description style={srOnly}>{t('pos.discountTitle')}</Dialog.Description>
          </div>

          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <Button
                variant={isPercent ? 'primary' : 'secondary'}
                size="md"
                onClick={() => switchMode('percent')}
                style={{ flex: 1 }}
              >
                {t('pos.discountPercent')}
              </Button>
              <Button
                variant={!isPercent ? 'primary' : 'secondary'}
                size="md"
                onClick={() => switchMode('amount')}
                style={{ flex: 1 }}
              >
                {t('pos.discountAmountKind')}
              </Button>
            </div>

            <Input
              autoFocus
              label={t('pos.discountValue')}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              inputMode={isPercent ? 'numeric' : 'decimal'}
              numeric
              suffix={isPercent ? '%' : undefined}
            />

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                padding: '14px 18px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--surface-sunken)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span
                  style={{
                    fontFamily: 'var(--font-ui)',
                    fontSize: 'var(--text-sm)',
                    color: 'var(--text-muted)',
                  }}
                >
                  {t('pos.discountResult')}
                </span>
                <MoneyAmount value={preview} size="sm" />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span
                  style={{
                    fontFamily: 'var(--font-ui)',
                    fontSize: 'var(--text-md)',
                    fontWeight: 700,
                    color: 'var(--text-strong)',
                  }}
                >
                  {t('pos.discountNewTotal')}
                </span>
                <MoneyAmount value={newTotal} size="md" weight={700} />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, padding: '0 24px 22px' }}>
            <Button variant="secondary" size="lg" onClick={onClose} style={{ flex: 1 }}>
              {t('components.paymentModal.back')}
            </Button>
            {hasActiveDiscount && (
              <Button variant="secondary" size="lg" onClick={clearDiscount} style={{ flex: 1 }}>
                {t('pos.discountClear')}
              </Button>
            )}
            <Button variant="success" size="lg" disabled={!valid} onClick={apply} style={{ flex: 2 }}>
              {t('pos.discountApply')}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
