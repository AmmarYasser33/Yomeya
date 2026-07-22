import { useState, useId } from 'react'
import { useEscapeToClose } from '../../lib/useModalDismiss'
import { Button, Input, Toast } from '../../components'
import { t, parseMoney } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { invalidateMoney } from '../../lib/queryClient'

export function CollectModal({ customerId, open, onClose }: { customerId: number; open: boolean; onClose: () => void }) {
  const utils = trpc.useUtils()
  const { data: customer } = trpc.parties.getCustomer.useQuery({ id: customerId })
  const collect = trpc.parties.collect.useMutation({
    onSuccess: () => {
      utils.parties.listCustomers.invalidate()        // debtor ledger + receivable total
      utils.parties.listCustomerOptions.invalidate()  // all-customers tab + search balances
      utils.parties.getCustomer.invalidate({ id: customerId })
      utils.parties.customerStatement.invalidate({ id: customerId })
      invalidateMoney()                               // collected cash hits the drawer (TopBar pill)
      onClose()
    },
  })
  const [raw, setRaw] = useState('')
  const titleId = useId()
  useEscapeToClose(open, onClose)
  if (!open) return null
  const piastres = parseMoney(raw)
  // Collecting more than the outstanding balance leaves the customer in credit (the shop owes them).
  // It's allowed (a deposit/advance) but worth flagging so a typo doesn't silently overpay.
  const overpaying = customer != null && piastres > customer.balance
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
          {t('parties.collectTitle')} {customer?.name}
        </h3>
        <Input
          label={t('parties.collectAmount')}
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          autoFocus
          numeric
        />
        {overpaying && (
          <Toast tone="warn" title={t('parties.overpayWarn')} />
        )}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button variant="secondary" onClick={onClose}>
            {t('parties.cancel')}
          </Button>
          <Button
            variant="success"
            disabled={piastres <= 0 || collect.isPending}
            onClick={() => collect.mutate({ customerId, amount: piastres })}
          >
            {t('parties.collectConfirm')}
          </Button>
        </div>
      </div>
    </div>
  )
}
