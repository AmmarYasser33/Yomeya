import * as React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Button, Input, MoneyAmount } from '../../components'
import { parseMoney, t } from '../../i18n'
import { makeTrpcClient } from '../../lib/trpc'
import { invalidateMoney } from '../../lib/queryClient'
import { useCashStore } from '../../stores/cash'

interface DepositModalProps {
  open: boolean
  onClose: () => void
  onDone: () => void
}

export function DepositModal({ open, onClose, onDone }: DepositModalProps): React.JSX.Element {
  const [amtRaw, setAmtRaw] = React.useState('')
  const [note, setNote] = React.useState('')
  const [busy, setBusy] = React.useState(false)

  const clientRef = React.useRef<ReturnType<typeof makeTrpcClient> | null>(null)
  if (clientRef.current === null) {
    try { clientRef.current = makeTrpcClient() } catch { /* no bridge in test */ }
  }

  const amtPiastres = amtRaw ? parseMoney(amtRaw) : 0
  const canSave = amtPiastres > 0

  function reset() {
    setAmtRaw('')
    setNote('')
  }

  async function handleSave() {
    if (!canSave) return
    const client = clientRef.current
    if (!client) return
    setBusy(true)
    try {
      await client.cash.deposit.mutate({ amount: amtPiastres, note: note.trim() || undefined })
      const bal = await client.cash.drawerBalance.query()
      useCashStore.getState().setDrawerBalance(bal.piastres)
      invalidateMoney() // refresh the always-mounted TopBar drawer pill (it reads the query cache, not the store)
      reset()
      onDone()
    } catch { /* surface via caller */ } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) { reset(); onClose() } }}>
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
            width: 480,
            maxWidth: '92vw',
            background: 'var(--surface-card)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-modal)',
            overflow: 'hidden',
            zIndex: 51,
            direction: 'rtl',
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
              {t('cash.deposit')}
            </Dialog.Title>
            <Dialog.Description style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
              {t('cash.deposit')}
            </Dialog.Description>
          </div>

          <div style={{ padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Input
              label={t('cash.amountLabel')}
              numeric
              suffix={t('components.currencySuffix')}
              placeholder="0.00"
              value={amtRaw}
              onChange={(e) => setAmtRaw(e.target.value)}
              autoFocus
            />
            <Input
              label={t('cash.noteLabel')}
              placeholder={t('cash.depositPlaceholder')}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            {amtPiastres > 0 && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 18px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--money-in-wash)',
              }}>
                <span style={{ fontFamily: 'var(--font-ui)', color: 'var(--money-in)', fontWeight: 700 }}>
                  {t('cash.willEnter')}
                </span>
                <MoneyAmount value={amtPiastres} tone="in" size="md" showSign />
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: 12, padding: '0 24px 22px' }}>
            <Button variant="secondary" size="lg" onClick={() => { reset(); onClose() }} style={{ flex: 1 }}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="success"
              size="lg"
              disabled={!canSave || busy}
              onClick={handleSave}
              style={{ flex: 2 }}
            >
              {t('cash.depositConfirm')}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
