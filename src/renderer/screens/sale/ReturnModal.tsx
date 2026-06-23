import * as React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Button, MoneyAmount } from '../../components'
import { parseMoney, t } from '../../i18n'
import { makeTrpcClient } from '../../lib/trpc'
import type { InvoiceDetail } from '../../../main/routers/pos'

interface ReturnModalProps {
  open: boolean
  onClose: () => void
  onDone: () => void
}

type ReturnMode = 'full' | 'partial' | 'free'

export function ReturnModal({ open, onClose, onDone }: ReturnModalProps): React.JSX.Element {
  const [mode, setMode] = React.useState<ReturnMode>('full')
  const [invoiceQuery, setInvoiceQuery] = React.useState('')
  const [invoices, setInvoices] = React.useState<InvoiceDetail[]>([])
  const [selInvoice, setSelInvoice] = React.useState<InvoiceDetail | null>(null)
  const [selLineIdx, setSelLineIdx] = React.useState(0)
  const [returnQty, setReturnQty] = React.useState(1)
  // Free-return fields
  const [freeDesc, setFreeDesc] = React.useState('')
  const [freeQty, setFreeQty] = React.useState(1)
  const [freePrice, setFreePrice] = React.useState('')
  const [busy, setBusy] = React.useState(false)

  const clientRef = React.useRef<ReturnType<typeof makeTrpcClient> | null>(null)
  if (clientRef.current === null) {
    try { clientRef.current = makeTrpcClient() } catch { /* no bridge in test */ }
  }

  React.useEffect(() => {
    if (!open) return
    const client = clientRef.current
    if (!client) return
    ;(async () => {
      try {
        const results = await client.pos.findReturnable.query({ q: invoiceQuery })
        setInvoices(results)
        if (results.length > 0 && selInvoice === null) setSelInvoice(results[0])
      } catch { /* bridge unavailable */ }
    })()
  }, [open, invoiceQuery, selInvoice])

  const selLine = selInvoice ? selInvoice.lines[selLineIdx] : null
  const refund = selLine ? returnQty * selLine.unitPrice : 0
  const fullRefund = selInvoice
    ? selInvoice.lines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0)
    : 0
  const freePricePiastres = freePrice ? parseMoney(freePrice) : 0

  async function handleConfirm() {
    const client = clientRef.current
    if (!client) return
    setBusy(true)
    try {
      if (mode === 'full' && selInvoice) {
        await client.pos.saveReturn.mutate({
          branchId: 1,
          refInvoiceId: selInvoice.id,
          lines: selInvoice.lines.map((l) => ({
            itemId: l.itemId ?? undefined,
            variantId: l.variantId ?? undefined,
            qty: l.qty,
          })),
        })
      } else if (mode === 'partial' && selInvoice && selLine) {
        await client.pos.saveReturn.mutate({
          branchId: 1,
          refInvoiceId: selInvoice.id,
          lines: [{ itemId: selLine.itemId ?? undefined, variantId: selLine.variantId ?? undefined, qty: returnQty }],
        })
      } else if (mode === 'free' && freeDesc && freeQty > 0 && freePricePiastres > 0) {
        await client.pos.saveReturn.mutate({
          branchId: 1,
          lines: [],
          freeLines: [{ description: freeDesc, qty: freeQty, unitPrice: freePricePiastres }],
        })
      }
      onDone()
    } catch { /* surface to user if needed */ } finally {
      setBusy(false)
    }
  }

  const modeLabel: Record<ReturnMode, string> = {
    full: t('pos.returnFull'),
    partial: t('pos.returnPartial'),
    free: t('pos.returnFree'),
  }

  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onClose() }}>
      <Dialog.Portal>
        <Dialog.Overlay
          style={{ position: 'fixed', inset: 0, background: 'rgba(28,22,12,0.42)', zIndex: 50 }}
        />
        <Dialog.Content
          style={{
            position: 'fixed',
            top: '50%',
            insetInlineStart: '50%',
            transform: 'translate(-50%, -50%)',
            width: 520,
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
              {t('pos.returnTitle')}
            </Dialog.Title>
            <Dialog.Description style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
              {t('pos.returnTitle')}
            </Dialog.Description>
          </div>

          {/* Mode tabs */}
          <div style={{ display: 'flex', gap: 8, padding: '16px 24px 0' }}>
            {(['full', 'partial', 'free'] as ReturnMode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                style={{
                  padding: '6px 16px',
                  borderRadius: 'var(--radius-md)',
                  border: `1.5px solid ${mode === m ? 'var(--brand)' : 'var(--border-default)'}`,
                  background: mode === m ? 'var(--brand-wash)' : 'var(--surface-card)',
                  fontFamily: 'var(--font-ui)',
                  fontWeight: mode === m ? 700 : 400,
                  color: mode === m ? 'var(--brand)' : 'var(--text-body)',
                  cursor: 'pointer',
                }}
              >
                {modeLabel[m]}
              </button>
            ))}
          </div>

          <div style={{ padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {mode === 'free' ? (
              <>
                {/* Free return */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <input
                    value={freeDesc}
                    onChange={(e) => setFreeDesc(e.target.value)}
                    placeholder={t('pos.searchPlaceholder')}
                    style={{
                      width: '100%',
                      height: 44,
                      padding: '0 14px',
                      border: '1px solid var(--border-default)',
                      borderRadius: 'var(--radius-md)',
                      fontFamily: 'var(--font-ui)',
                      background: 'var(--surface-raised)',
                      boxSizing: 'border-box',
                    }}
                  />
                  <div style={{ display: 'flex', gap: 12 }}>
                    <input
                      value={freeQty}
                      type="number"
                      min={1}
                      onChange={(e) => setFreeQty(Number(e.target.value))}
                      style={{
                        width: 80,
                        height: 44,
                        padding: '0 14px',
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-md)',
                        fontFamily: 'var(--font-number)',
                        background: 'var(--surface-raised)',
                        boxSizing: 'border-box',
                      }}
                    />
                    <input
                      value={freePrice}
                      inputMode="decimal"
                      onChange={(e) => setFreePrice(e.target.value)}
                      placeholder="0.00"
                      style={{
                        flex: 1,
                        height: 44,
                        padding: '0 14px',
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-md)',
                        fontFamily: 'var(--font-number)',
                        background: 'var(--surface-raised)',
                        boxSizing: 'border-box',
                        direction: 'ltr',
                      }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Invoice search (shared by full + partial) */}
                <input
                  value={invoiceQuery}
                  onChange={(e) => setInvoiceQuery(e.target.value)}
                  placeholder={t('pos.searchPlaceholder')}
                  style={{
                    width: '100%',
                    height: 44,
                    padding: '0 14px',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-md)',
                    fontFamily: 'var(--font-ui)',
                    background: 'var(--surface-raised)',
                    boxSizing: 'border-box',
                  }}
                />

                {mode === 'full' ? (
                  <>
                    {/* Full-return: invoice selector */}
                    <div>
                      <div style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
                        {t('pos.returnFrom')}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
                        {invoices.map((inv) => {
                          const isSelected = selInvoice?.id === inv.id
                          return (
                            <button
                              key={inv.id}
                              onClick={() => { setSelInvoice(inv) }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 10,
                                padding: '12px 14px',
                                borderRadius: 'var(--radius-md)',
                                cursor: 'pointer',
                                textAlign: 'start',
                                border: `1.5px solid ${isSelected ? 'var(--brand)' : 'var(--border-default)'}`,
                                background: isSelected ? 'var(--brand-wash)' : 'var(--surface-card)',
                              }}
                            >
                              <span style={{ fontFamily: 'var(--font-ui)', fontWeight: isSelected ? 700 : 500, color: isSelected ? 'var(--brand)' : 'var(--text-strong)' }}>
                                {t('pos.invoiceHash')}{inv.no}
                              </span>
                              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--text-subtle)' }}>
                                  {inv.lines.length}
                                </span>
                                <MoneyAmount
                                  value={inv.lines.reduce((s, l) => s + l.qty * l.unitPrice, 0)}
                                  size="sm"
                                  weight={600}
                                />
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Full-return refund callout */}
                    {selInvoice && (
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '14px 18px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--money-out-wash)',
                      }}>
                        <span style={{ fontFamily: 'var(--font-ui)', color: 'var(--money-out)', fontWeight: 700 }}>
                          {t('pos.returnRefund')}
                        </span>
                        <MoneyAmount value={fullRefund} tone="out" size="md" />
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {/* Partial: line-level selector */}
                    <div>
                      <div style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
                        {t('pos.returnFrom')}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
                        {invoices.flatMap((inv) =>
                          inv.lines.map((line, li) => {
                            const isSelected = selInvoice?.id === inv.id && selLineIdx === li
                            return (
                              <button
                                key={`${inv.id}-${li}`}
                                onClick={() => { setSelInvoice(inv); setSelLineIdx(li); setReturnQty(1) }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: 10,
                                  padding: '12px 14px',
                                  borderRadius: 'var(--radius-md)',
                                  cursor: 'pointer',
                                  textAlign: 'start',
                                  border: `1.5px solid ${isSelected ? 'var(--brand)' : 'var(--border-default)'}`,
                                  background: isSelected ? 'var(--brand-wash)' : 'var(--surface-card)',
                                }}
                              >
                                <span style={{ fontFamily: 'var(--font-ui)', fontWeight: isSelected ? 700 : 500, color: isSelected ? 'var(--brand)' : 'var(--text-strong)' }}>
                                  {line.name || line.description}
                                </span>
                                <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--text-subtle)' }}>
                                    {t('pos.invoiceHash')}{inv.no}
                                  </span>
                                  <MoneyAmount value={line.unitPrice} size="sm" weight={600} />
                                </span>
                              </button>
                            )
                          }),
                        )}
                      </div>
                    </div>

                    {/* Qty stepper — ranges over actual remaining qty */}
                    {selLine && (
                      <div>
                        <div style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
                          {t('pos.returnQty')}
                        </div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {Array.from({ length: selLine.qty }, (_, i) => i + 1).map((q) => (
                            <button
                              key={q}
                              onClick={() => setReturnQty(q)}
                              style={{
                                width: 52,
                                height: 44,
                                border: `1.5px solid ${returnQty === q ? 'var(--brand)' : 'var(--border-default)'}`,
                                borderRadius: 'var(--radius-md)',
                                background: returnQty === q ? 'var(--brand-wash)' : 'var(--surface-card)',
                                fontFamily: 'var(--font-number)',
                                fontWeight: 700,
                                color: returnQty === q ? 'var(--brand)' : 'var(--text-body)',
                                cursor: 'pointer',
                              }}
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Refund callout */}
                    {selLine && (
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '14px 18px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--money-out-wash)',
                      }}>
                        <span style={{ fontFamily: 'var(--font-ui)', color: 'var(--money-out)', fontWeight: 700 }}>
                          {t('pos.returnRefund')}
                        </span>
                        <MoneyAmount value={refund} tone="out" size="md" />
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            <div style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
              {t('pos.returnNote')}
            </div>
          </div>

          {/* Footer */}
          <div style={{ display: 'flex', gap: 12, padding: '0 24px 22px' }}>
            <Button variant="secondary" size="lg" onClick={onClose} style={{ flex: 1 }}>
              {t('pos.returnBack')}
            </Button>
            <Button
              variant="primary"
              size="lg"
              disabled={busy}
              onClick={handleConfirm}
              style={{ flex: 2 }}
            >
              {t('pos.returnConfirm')}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
