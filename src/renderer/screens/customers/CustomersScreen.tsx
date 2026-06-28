import { useState } from 'react'
import { StatCard, LedgerCard, Button, EmptyState, Input, Toast } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { useCustomersStore } from '../../stores/customers'
import { CustomerStatement } from './CustomerStatement'
import { NewCustomerModal } from './NewCustomerModal'
import { CollectModal } from './CollectModal'

export function CustomersScreen() {
  // Two lists: the debtor ledger (balance > 0) drives the default view + the receivable total; the
  // full options list backs search so a settled or freshly-created (zero-balance) customer is reachable.
  const { data: debtors = [] } = trpc.parties.listCustomers.useQuery()
  const { data: everyone = [] } = trpc.parties.listCustomerOptions.useQuery()
  const { selectedId, select } = useCustomersStore()
  const [newOpen, setNewOpen] = useState(false)
  const [collectFor, setCollectFor] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<'debtors' | 'all'>('debtors')
  const [toast, setToast] = useState<string | null>(null)
  const total = debtors.reduce((s, r) => s + r.balance, 0)

  const norm = query.trim()
  // Debtor rows carry real aging; the full options list doesn't, so those age-badge as 0 (settled
  // or simply un-aged). A debtor shown via search/all-tab still shows their collect button (balance > 0).
  const ageById = new Map(debtors.map((d) => [d.id, d.ageDays]))
  // Search always spans every customer; otherwise the tab picks the base list (debtors vs everyone).
  const showing = norm
    ? everyone.filter((c) => c.name.includes(norm) || (c.phone ?? '').includes(norm))
    : tab === 'all'
      ? everyone
      : debtors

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
      <aside style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
        <StatCard
          label={t('parties.totalReceivable')}
          value={total}
          money
          tone="out"
          sub={t('parties.totalReceivableSub')}
        />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('parties.searchCustomers')}
          aria-label={t('parties.searchCustomers')}
        />
        {/* Browse who owes money (the default ledger) or the full customer list. Search overrides both. */}
        <div role="tablist" style={{ display: 'flex', gap: 8 }}>
          {(['debtors', 'all'] as const).map((key) => (
            <Button
              key={key}
              variant={tab === key ? 'primary' : 'secondary'}
              size="sm"
              fullWidth
              onClick={() => setTab(key)}
            >
              {t(key === 'debtors' ? 'parties.tabDebtors' : 'parties.tabAll')}
            </Button>
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', flex: 1 }}>
          {showing.length === 0 ? (
            <EmptyState message={t(norm ? 'parties.noMatches' : 'parties.noCustomers')} />
          ) : (
            showing.map((r) => (
              <LedgerCard
                key={r.id}
                name={r.name}
                balance={r.balance}
                type="customer"
                ageDays={ageById.get(r.id) ?? 0}
                phone={r.phone ?? undefined}
                onAction={() => setCollectFor(r.id)}
                onClick={() => select(r.id)}
              />
            ))
          )}
        </div>
        <Button variant="secondary" onClick={() => setNewOpen(true)}>
          {t('parties.newCustomer')}
        </Button>
      </aside>
      {newOpen && (
        <NewCustomerModal
          open
          onClose={() => setNewOpen(false)}
          onCreated={(id) => { select(id); setToast(t('parties.customerCreated')) }}
        />
      )}
      {collectFor != null && (
        <CollectModal customerId={collectFor} open onClose={() => setCollectFor(null)} />
      )}
      {toast && (
        <div style={{ position: 'fixed', insetInlineStart: 24, bottom: 24, zIndex: 60 }}>
          <Toast tone="success" title={toast} onClose={() => setToast(null)} />
        </div>
      )}
    </div>
  )
}
