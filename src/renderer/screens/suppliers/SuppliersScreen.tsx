import { useState } from 'react'
import { StatCard, LedgerCard, Button, EmptyState } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { NewSupplierModal } from './NewSupplierModal'
import { PayModal } from './PayModal'
import { NewPurchaseModal } from './NewPurchaseModal'

export function SuppliersScreen() {
  const { data: rows = [] } = trpc.parties.listSuppliers.useQuery()
  const [newOpen, setNewOpen] = useState(false)
  const [purchaseOpen, setPurchaseOpen] = useState(false)
  const [payFor, setPayFor] = useState<number | null>(null)
  const total = rows.reduce((s, r) => s + r.balance, 0)

  return (
    <div
      dir="rtl"
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 380px',
        gap: 16,
        padding: 24,
        height: '100%',
        boxSizing: 'border-box',
      }}
    >
      <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Button variant="primary" onClick={() => setPurchaseOpen(true)}>
          {t('parties.newPurchase')}
        </Button>
        <EmptyState message={t('parties.purchasesTitle')} />
      </section>
      <aside style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <StatCard
          label={t('parties.totalPayable')}
          value={total}
          money
          tone="out"
          sub={t('parties.totalPayableSub')}
        />
        {rows.map((r) => (
          <LedgerCard
            key={r.id}
            name={r.name}
            balance={r.balance}
            type="supplier"
            phone={r.phone ?? undefined}
            onAction={() => setPayFor(r.id)}
          />
        ))}
        <Button variant="secondary" onClick={() => setNewOpen(true)}>
          {t('parties.newSupplier')}
        </Button>
      </aside>
      {newOpen && <NewSupplierModal open onClose={() => setNewOpen(false)} />}
      {purchaseOpen && <NewPurchaseModal open onClose={() => setPurchaseOpen(false)} />}
      {payFor != null && <PayModal supplierId={payFor} open onClose={() => setPayFor(null)} />}
    </div>
  )
}
