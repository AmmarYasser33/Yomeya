import * as React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Button, Input, Toast } from '../../components'
import { parseMoney, t } from '../../i18n'
import { makeTrpcClient } from '../../lib/trpc'
import { appErrorMessage } from '../../lib/appError'

interface NewModelModalProps {
  open: boolean
  onClose: () => void
  onDone: () => void
}

interface OverrideDraft {
  barcode: string
  price: string
}

// Split a comma-separated field into trimmed, de-duped tokens. Accepts both the Latin ',' and the
// Arabic '،' separator.
export function splitTokens(raw: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const part of raw.split(/[,،]/)) {
    const tok = part.trim()
    if (tok && !seen.has(tok)) { seen.add(tok); out.push(tok) }
  }
  return out
}

export function NewModelModal({ open, onClose, onDone }: NewModelModalProps): React.JSX.Element {
  const [name, setName] = React.useState('')
  const [priceRaw, setPriceRaw] = React.useState('')
  const [reorderRaw, setReorderRaw] = React.useState('')
  const [sizesRaw, setSizesRaw] = React.useState('')
  const [colorsRaw, setColorsRaw] = React.useState('')
  const [step, setStep] = React.useState<0 | 1>(0)
  const [overrides, setOverrides] = React.useState<Record<string, OverrideDraft>>({})
  const [busy, setBusy] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  const clientRef = React.useRef<ReturnType<typeof makeTrpcClient> | null>(null)
  if (clientRef.current === null) {
    try { clientRef.current = makeTrpcClient() } catch { /* no bridge in test */ }
  }

  // Compute قرش integers using parseMoney — never parseFloat
  const sizes = splitTokens(sizesRaw)
  const colors = splitTokens(colorsRaw)
  const pricePiastres = priceRaw ? parseMoney(priceRaw) : 0
  const basicsValid = name.trim().length > 0 && pricePiastres > 0 && sizes.length > 0 && colors.length > 0
  const cells = sizes.flatMap((s) => colors.map((c) => ({ size: s, color: c, key: `${s}|${c}` })))

  function resetForm() {
    setName('')
    setPriceRaw('')
    setReorderRaw('')
    setSizesRaw('')
    setColorsRaw('')
    setOverrides({})
    setStep(0)
    setErrorMsg(null)
  }

  function setOverride(key: string, patch: Partial<OverrideDraft>) {
    setOverrides((prev) => ({
      ...prev,
      [key]: { barcode: prev[key]?.barcode ?? '', price: prev[key]?.price ?? '', ...patch },
    }))
  }

  async function handleSave() {
    const client = clientRef.current
    if (!client) return
    setBusy(true)
    try {
      const built: { size: string; color: string; priceOverride?: number; barcode?: string }[] = []
      for (const cell of cells) {
        const ov = overrides[cell.key]
        const price = ov?.price ? parseMoney(ov.price) : undefined
        const barcode = ov?.barcode?.trim() || undefined
        if (price != null || barcode) built.push({ size: cell.size, color: cell.color, priceOverride: price, barcode })
      }
      await client.inventory.createModel.mutate({
        name: name.trim(),
        unit: t('inventory.defaultUnit'),
        price: pricePiastres,
        sizes,
        colors,
        reorderLevel: reorderRaw ? parseInt(reorderRaw, 10) : undefined,
        overrides: built.length ? built : undefined,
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
            maxHeight: '86vh',
            display: 'flex',
            flexDirection: 'column',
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
              {t('inventory.newModel')}
            </Dialog.Title>
            <Dialog.Description style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
              {t('inventory.newModel')}
            </Dialog.Description>
          </div>

          {/* Body */}
          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16, overflowY: 'auto', flex: 1, minHeight: 0 }}>
            {step === 0 ? (
              <>
                <Input
                  label={t('inventory.form.name')}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <Input
                    label={t('inventory.form.price')}
                    value={priceRaw}
                    inputMode="decimal"
                    onChange={(e) => setPriceRaw(e.target.value)}
                    placeholder="0.00"
                  />
                  <Input
                    label={t('inventory.form.reorder')}
                    value={reorderRaw}
                    inputMode="numeric"
                    onChange={(e) => setReorderRaw(e.target.value)}
                    placeholder="5"
                  />
                </div>

                <Input
                  label={t('inventory.form.sizes')}
                  value={sizesRaw}
                  onChange={(e) => setSizesRaw(e.target.value)}
                  placeholder={t('inventory.form.sizesPlaceholder')}
                />
                <Input
                  label={t('inventory.form.colors')}
                  value={colorsRaw}
                  onChange={(e) => setColorsRaw(e.target.value)}
                  placeholder={t('inventory.form.colorsPlaceholder')}
                />
              </>
            ) : (
              <>
                <span
                  style={{
                    fontFamily: 'var(--font-ui)',
                    fontSize: 'var(--text-md)',
                    fontWeight: 'var(--weight-bold)',
                    color: 'var(--text-strong)',
                  }}
                >
                  {t('inventory.form.variantsPreview').replace('{n}', String(cells.length))}
                </span>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto' }}>
                  {cells.map((cell) => (
                    <div
                      key={cell.key}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr 1fr',
                        gap: 10,
                        alignItems: 'center',
                        padding: '10px 12px',
                        background: 'var(--surface-sunken)',
                        borderRadius: 'var(--radius-md)',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--font-ui)',
                          fontSize: 'var(--text-sm)',
                          fontWeight: 700,
                          color: 'var(--text-body)',
                        }}
                      >
                        {cell.size} / {cell.color}
                      </span>
                      <Input
                        aria-label={`${cell.size} ${cell.color} ${t('inventory.form.barcode')}`}
                        value={overrides[cell.key]?.barcode ?? ''}
                        inputMode="numeric"
                        onChange={(e) => setOverride(cell.key, { barcode: e.target.value })}
                        placeholder={t('inventory.form.barcode')}
                      />
                      <Input
                        aria-label={`${cell.size} ${cell.color} ${t('inventory.form.priceOverride')}`}
                        value={overrides[cell.key]?.price ?? ''}
                        inputMode="decimal"
                        onChange={(e) => setOverride(cell.key, { price: e.target.value })}
                        placeholder={t('inventory.form.priceOverride')}
                      />
                    </div>
                  ))}
                </div>
              </>
            )}

            {errorMsg && <Toast tone="danger" title={errorMsg} />}
          </div>

          {/* Footer */}
          <div style={{ display: 'flex', gap: 12, padding: '16px 24px 22px', borderTop: '1px solid var(--border-subtle)' }}>
            {step === 0 ? (
              <>
                <Button variant="secondary" size="lg" onClick={() => { resetForm(); onClose() }} style={{ flex: 1 }}>
                  {t('common.cancel')}
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  disabled={!basicsValid}
                  onClick={() => setStep(1)}
                  style={{ flex: 2 }}
                >
                  {t('onboarding.next')}
                </Button>
              </>
            ) : (
              <>
                <Button variant="secondary" size="lg" onClick={() => setStep(0)} style={{ flex: 1 }}>
                  {t('onboarding.back')}
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  disabled={busy}
                  onClick={handleSave}
                  style={{ flex: 2 }}
                >
                  {t('inventory.form.saveModel')}
                </Button>
              </>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
