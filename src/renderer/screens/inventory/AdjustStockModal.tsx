import * as React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Button, Input } from '../../components'
import { t } from '../../i18n'
import { makeTrpcClient } from '../../lib/trpc'
import { appErrorMessage } from '../../lib/appError'

interface AdjustStockModalProps {
  open: boolean
  itemId?: number
  variantId?: number
  onClose: () => void
  onDone: () => void
}

type AdjustReason = 'damage' | 'count' | 'other'

export function AdjustStockModal({
  open,
  itemId,
  variantId,
  onClose,
  onDone,
}: AdjustStockModalProps): React.JSX.Element {
  const [deltaRaw, setDeltaRaw] = React.useState('')
  const [reason, setReason] = React.useState<AdjustReason>('count')
  const [note, setNote] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  const clientRef = React.useRef<ReturnType<typeof makeTrpcClient> | null>(null)
  if (clientRef.current === null) {
    try { clientRef.current = makeTrpcClient() } catch { /* no bridge in test */ }
  }

  const delta = parseInt(deltaRaw, 10)
  const valid = !isNaN(delta) && delta !== 0

  const reasons: { key: AdjustReason; label: string }[] = [
    { key: 'count', label: t('inventory.reasonCount') },
    { key: 'damage', label: t('inventory.reasonDamage') },
    { key: 'other', label: t('inventory.reasonOther') },
  ]

  function resetForm() {
    setDeltaRaw('')
    setReason('count')
    setNote('')
    setErrorMsg(null)
  }

  async function handleConfirm() {
    if (!valid) return
    const client = clientRef.current
    if (!client) return
    setBusy(true)
    try {
      await client.inventory.adjustStock.mutate({
        itemId,
        variantId,
        qtyDelta: delta,
        reason,
        note: note.trim() || undefined,
      })
      resetForm()
      onDone()
    } catch (err: unknown) {
      setErrorMsg(appErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) { resetForm(); onClose() }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay
          style={{ position: 'fixed', inset: 0, background: 'var(--overlay-scrim)', zIndex: 50 }}
        />
        <Dialog.Content
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: 440,
            maxWidth: '92vw',
            background: 'var(--surface-card)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-modal)',
            overflow: 'hidden',
            zIndex: 51,
            direction: 'rtl',
          }}
        >
          {/* Header */}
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
              {t('inventory.adjust')}
            </Dialog.Title>
            <Dialog.Description style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
              {t('inventory.adjust')}
            </Dialog.Description>
          </div>

          {/* Body */}
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Delta input */}
            <Input
              label={t('inventory.form.qtyDelta')}
              value={deltaRaw}
              inputMode="numeric"
              onChange={(e) => setDeltaRaw(e.target.value)}
              placeholder={t('inventory.form.deltaPlaceholder')}
              autoFocus
            />

            {/* Reason selector */}
            <div>
              <div
                style={{
                  fontFamily: 'var(--font-ui)',
                  fontSize: 'var(--text-sm)',
                  fontWeight: 700,
                  color: 'var(--text-muted)',
                  marginBottom: 8,
                }}
              >
                {t('inventory.form.reason')}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {reasons.map((r) => (
                  <button
                    key={r.key}
                    onClick={() => setReason(r.key)}
                    style={{
                      padding: '6px 16px',
                      borderRadius: 'var(--radius-md)',
                      border: `1.5px solid ${reason === r.key ? 'var(--brand)' : 'var(--border-default)'}`,
                      background: reason === r.key ? 'var(--brand-wash)' : 'var(--surface-card)',
                      fontFamily: 'var(--font-ui)',
                      fontWeight: reason === r.key ? 700 : 400,
                      color: reason === r.key ? 'var(--brand)' : 'var(--text-body)',
                      cursor: 'pointer',
                    }}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Note */}
            <Input
              label={t('inventory.form.note')}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="..."
            />

            {errorMsg && (
              <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--money-out)' }}>
                {errorMsg}
              </span>
            )}
          </div>

          {/* Footer */}
          <div style={{ display: 'flex', gap: 12, padding: '0 24px 22px' }}>
            <Button variant="secondary" size="lg" onClick={() => { resetForm(); onClose() }} style={{ flex: 1 }}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              size="lg"
              disabled={!valid || busy}
              onClick={handleConfirm}
              style={{ flex: 2 }}
            >
              {t('inventory.form.confirmAdjust')}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
