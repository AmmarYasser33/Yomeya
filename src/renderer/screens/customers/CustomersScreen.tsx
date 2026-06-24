import { useState } from 'react'
import { StatCard, LedgerCard, Button, EmptyState } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { useCustomersStore } from '../../stores/customers'
import { CustomerStatement } from './CustomerStatement'
import { NewCustomerModal } from './NewCustomerModal'
import { CollectModal } from './CollectModal'

export function CustomersScreen() {
  const { data: rows = [] } = trpc.parties.listCustomers.useQuery()
  const { selectedId, select } = useCustomersStore()
  const [newOpen, setNewOpen] = useState(false)
  const [collectFor, setCollectFor] = useState<number | null>(null)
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
      <section>
        {selectedId ? (
          <CustomerStatement customerId={selectedId} />
        ) : (
          <EmptyState message={t('parties.customersQuestion')} />
        )}
      </section>
      <aside style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <StatCard
          label={t('parties.totalReceivable')}
          value={total}
          money
          tone="out"
          sub={t('parties.totalReceivableSub')}
        />
        {rows.map((r) => (
          <LedgerCard
            key={r.id}
            name={r.name}
            balance={r.balance}
            type="customer"
            ageDays={r.ageDays}
            phone={r.phone ?? undefined}
            onAction={() => setCollectFor(r.id)}
            onClick={() => select(r.id)}
          />
        ))}
        <Button variant="secondary" onClick={() => setNewOpen(true)}>
          {t('parties.newCustomer')}
        </Button>
      </aside>
      {newOpen && <NewCustomerModal open onClose={() => setNewOpen(false)} />}
      {collectFor != null && (
        <CollectModal customerId={collectFor} open onClose={() => setCollectFor(null)} />
      )}
    </div>
  )
}
