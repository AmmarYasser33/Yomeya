import * as React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Button, Input, Toast } from '../../components'
import { parseMoney, t } from '../../i18n'
import { makeTrpcClient } from '../../lib/trpc'
import { appErrorMessage } from '../../lib/appError'

interface NewItemModalProps {
  open: boolean
  onClose: () => void
  onDone: () => void
}

export function NewItemModal({ open, onClose, onDone }: NewItemModalProps): React.JSX.Element {
  const [name, setName] = React.useState('')
  const [barcode, setBarcode] = React.useState('')
  const [costRaw, setCostRaw] = React.useState('')
  const [priceRaw, setPriceRaw] = React.useState('')
  const [qtyRaw, setQtyRaw] = React.useState('')
  const [reorderRaw, setReorderRaw] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  const clientRef = React.useRef<ReturnType<typeof makeTrpcClient> | null>(null)
  if (clientRef.current === null) {
    try { clientRef.current = makeTrpcClient() } catch { /* no bridge in test */ }
  }

  // Compute قرش integers using parseMoney — never parseFloat
  const costPiastres = costRaw ? parseMoney(costRaw) : 0
  const pricePiastres = priceRaw ? parseMoney(priceRaw) : 0
  const belowCost = pricePiastres > 0 && costPiastres > 0 && pricePiastres < costPiastres
  const valid = name.trim().length > 0 && pricePiastres > 0

  function resetForm() {
    setName('')
    setBarcode('')
    setCostRaw('')
    setPriceRaw('')
    setQtyRaw('')
    setReorderRaw('')
    setErrorMsg(null)
  }

  async function handleSave() {
    if (!valid) return
    const client = clientRef.current
    if (!client) return
    setBusy(true)
    try {
      await client.inventory.createItem.mutate({
        name: name.trim(),
        unit: t('inventory.defaultUnit'),
        price: pricePiastres,
        costAvg: costPiastres > 0 ? costPiastres : undefined,
        qty: qtyRaw ? parseInt(qtyRaw, 10) : undefined,
        reorderLevel: reorderRaw ? parseInt(reorderRaw, 10) : undefined,
        barcode: barcode.trim() || undefined,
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
            width: 560,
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
              {t('inventory.newItem')}
            </Dialog.Title>
            <Dialog.Description style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
              {t('inventory.newItem')}
            </Dialog.Description>
          </div>

          {/* Body */}
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Name — full width */}
            <Input
              label={t('inventory.form.name')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('inventory.form.namePlaceholder')}
              autoFocus
            />

            {/* Cost + Price side by side */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Input
                label={t('inventory.form.cost')}
                value={costRaw}
                inputMode="decimal"
                onChange={(e) => setCostRaw(e.target.value)}
                placeholder="0.00"
              />
              <Input
                label={t('inventory.form.price')}
                value={priceRaw}
                inputMode="decimal"
                onChange={(e) => setPriceRaw(e.target.value)}
                placeholder="0.00"
              />
            </div>

            {/* Qty + Reorder side by side */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Input
                label={t('inventory.form.qty')}
                value={qtyRaw}
                inputMode="numeric"
                onChange={(e) => setQtyRaw(e.target.value)}
                placeholder="0"
              />
              <Input
                label={t('inventory.form.reorder')}
                value={reorderRaw}
                inputMode="numeric"
                onChange={(e) => setReorderRaw(e.target.value)}
                placeholder="5"
              />
            </div>

            {/* Barcode — full width */}
            <Input
              label={t('inventory.form.barcode')}
              value={barcode}
              inputMode="numeric"
              onChange={(e) => setBarcode(e.target.value)}
              placeholder={t('inventory.form.barcodePlaceholder')}
            />

            {/* Below-cost callout — amber/warn, non-blocking */}
            {belowCost && (
              <Toast
                tone="warn"
                title={t('inventory.belowCostWarn')}
              />
            )}

            {/* Hint */}
            <span
              style={{
                fontFamily: 'var(--font-ui)',
                fontSize: 'var(--text-sm)',
                color: 'var(--text-muted)',
              }}
            >
              {t('inventory.nameHint')}
            </span>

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
              onClick={handleSave}
              style={{ flex: 2 }}
            >
              {t('inventory.form.save')}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
