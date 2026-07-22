import { useState, useId } from 'react'
import { useEscapeToClose } from '../../lib/useModalDismiss'
import { Button, Input, MoneyAmount } from '../../components'
import { t, parseMoney } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { useSuppliersStore, toPurchaseLine } from '../../stores/suppliers'
import { invalidateMoney } from '../../lib/queryClient'
import { PurchaseLineGrid } from './PurchaseLineGrid'

export function NewPurchaseModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const utils = trpc.useUtils()
  // Options list (all suppliers) so a freshly created zero-balance supplier can be selected here.
  const { data: suppliers = [] } = trpc.parties.listSupplierOptions.useQuery(undefined, { enabled: open })
  const { lines, reset } = useSuppliersStore()
  const [supplierId, setSupplierId] = useState<number | null>(null)
  const [paidRaw, setPaidRaw] = useState('')
  const save = trpc.parties.savePurchase.useMutation({
    onSuccess: () => {
      utils.parties.listSuppliers.invalidate()
      utils.parties.listSupplierOptions.invalidate()
      invalidateMoney() // any cash paid now leaves the drawer (TopBar pill) + lands in the movements ledger
      reset()
      setSupplierId(null)
      setPaidRaw('')
      onClose()
    },
  })
  const titleId = useId()
  useEscapeToClose(open, onClose)
  if (!open) return null
  const total = lines.reduce((s, l) => s + l.lineTotal, 0)
  const paidCash = Math.min(parseMoney(paidRaw), total)
  const onCredit = total - paidCash
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--overlay-scrim)',
      }}
    >
      <div
        style={{
          background: 'var(--surface-card)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-lg)',
          padding: '28px 32px',
          width: 640,
          maxHeight: '90vh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
        }}
        dir="rtl"
      >
        <h3
          id={titleId}
          style={{
            fontFamily: 'var(--font-ui)',
            fontSize: 'var(--text-xl)',
            fontWeight: 'var(--weight-bold)',
            color: 'var(--text-strong)',
            margin: 0,
          }}
        >
          {t('parties.newPurchase')}
        </h3>
        <div>
          <label
            style={{
              fontFamily: 'var(--font-ui)',
              fontSize: 'var(--text-sm)',
              fontWeight: 'var(--weight-semibold)',
              color: 'var(--text-body)',
              display: 'block',
              marginBottom: 8,
            }}
          >
            {t('parties.chooseSupplier')}
          </label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {suppliers.map((s) => (
              <Button
                key={s.id}
                variant={supplierId === s.id ? 'primary' : 'secondary'}
                onClick={() => setSupplierId(s.id)}
              >
                {s.name}
              </Button>
            ))}
          </div>
        </div>
        <PurchaseLineGrid />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label
              style={{
                fontFamily: 'var(--font-ui)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-semibold)',
                color: 'var(--text-body)',
              }}
            >
              {t('parties.invoiceTotal')}
            </label>
            <MoneyAmount value={total} tone="neutral" size="lg" />
          </div>
          <Input
            label={t('parties.paidNow')}
            value={paidRaw}
            onChange={(e) => setPaidRaw(e.target.value)}
            numeric
          />
        </div>
        {onCredit > 0 && (
          <p
            style={{
              fontFamily: 'var(--font-ui)',
              fontSize: 'var(--text-sm)',
              color: 'var(--money-out)',
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <MoneyAmount value={onCredit} tone="out" />
            {t('parties.payStatus.credit')}
          </p>
        )}
        <p
          style={{
            fontFamily: 'var(--font-ui)',
            fontSize: 'var(--text-xs)',
            color: 'var(--text-subtle)',
            margin: 0,
          }}
        >
          {t('parties.purchaseFootnote')}
        </p>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button variant="secondary" onClick={onClose}>
            {t('parties.cancel')}
          </Button>
          <Button
            variant="success"
            disabled={lines.length === 0 || total === 0 || (onCredit > 0 && supplierId == null) || save.isPending}
            onClick={() =>
              save.mutate({
                branchId: 1,
                supplierId: supplierId ?? undefined,
                lines: lines.map(toPurchaseLine),
                total,
                paidCash,
                onCredit,
              })
            }
          >
            {t('parties.savePurchase')}
          </Button>
        </div>
      </div>
    </div>
  )
}
