import { useState, useId } from 'react'
import { useEscapeToClose } from '../../lib/useModalDismiss'
import { Button, Input } from '../../components'
import { t, parseMoney } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { invalidateMoney } from '../../lib/queryClient'

export function PayModal({ supplierId, open, onClose }: { supplierId: number; open: boolean; onClose: () => void }) {
  const utils = trpc.useUtils()
  const { data: supplier } = trpc.parties.getSupplier.useQuery({ id: supplierId })
  const pay = trpc.parties.pay.useMutation({
    onSuccess: () => {
      utils.parties.listSuppliers.invalidate()        // payable ledger + payable total
      utils.parties.listSupplierOptions.invalidate()  // all-suppliers tab + search balances
      utils.parties.getSupplier.invalidate({ id: supplierId })
      utils.parties.supplierStatement.invalidate({ id: supplierId })
      invalidateMoney()                               // payment leaves the drawer (TopBar pill)
      onClose()
    },
  })
  const [raw, setRaw] = useState('')
  const titleId = useId()
  useEscapeToClose(open, onClose)
  if (!open) return null
  const piastres = parseMoney(raw)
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
          width: 400,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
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
          {t('parties.pay')} {supplier?.name}
        </h3>
        <Input
          label={t('parties.payAmount')}
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          autoFocus
          numeric
        />
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button variant="secondary" onClick={onClose}>
            {t('parties.cancel')}
          </Button>
          <Button
            variant="primary"
            disabled={piastres <= 0 || pay.isPending}
            onClick={() => pay.mutate({ supplierId, amount: piastres })}
          >
            {t('parties.payConfirm')}
          </Button>
        </div>
      </div>
    </div>
  )
}
