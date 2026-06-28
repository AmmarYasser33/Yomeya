import { useState } from 'react'
import { StatCard, LedgerCard, Button, EmptyState, Input, Toast } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { useSuppliersStore } from '../../stores/suppliers'
import { SupplierStatement } from './SupplierStatement'
import { NewSupplierModal } from './NewSupplierModal'
import { PayModal } from './PayModal'
import { NewPurchaseModal } from './NewPurchaseModal'

export function SuppliersScreen() {
  // Two lists: the payable ledger (balance > 0) drives the default view + the payable total; the full
  // options list backs search/all-tab so a settled or freshly-created (zero-balance) supplier is reachable.
  const { data: payables = [] } = trpc.parties.listSuppliers.useQuery()
  const { data: everyone = [] } = trpc.parties.listSupplierOptions.useQuery()
  const { selectedId, select } = useSuppliersStore()
  const [newOpen, setNewOpen] = useState(false)
  const [purchaseOpen, setPurchaseOpen] = useState(false)
  const [payFor, setPayFor] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<'payables' | 'all'>('payables')
  const [toast, setToast] = useState<string | null>(null)
  const total = payables.reduce((s, r) => s + r.balance, 0)

  const norm = query.trim()
  // Search always spans every supplier; otherwise the tab picks the base list (payables vs everyone).
  const showing = norm
    ? everyone.filter((s) => s.name.includes(norm) || (s.phone ?? '').includes(norm))
    : tab === 'all'
      ? everyone
      : payables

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
          <SupplierStatement supplierId={selectedId} />
        ) : (
          <EmptyState message={t('parties.selectSupplierHint')} />
        )}
      </section>
      <aside style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
        <StatCard
          label={t('parties.totalPayable')}
          value={total}
          money
          tone="out"
          sub={t('parties.totalPayableSub')}
        />
        <Button variant="primary" onClick={() => setPurchaseOpen(true)}>
          {t('parties.newPurchase')}
        </Button>
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('parties.searchSuppliers')}
          aria-label={t('parties.searchSuppliers')}
        />
        {/* Browse who I owe (the default ledger) or the full supplier list. Search overrides both. */}
        <div role="tablist" style={{ display: 'flex', gap: 8 }}>
          {(['payables', 'all'] as const).map((key) => (
            <Button
              key={key}
              variant={tab === key ? 'primary' : 'secondary'}
              size="sm"
              fullWidth
              onClick={() => setTab(key)}
            >
              {t(key === 'payables' ? 'parties.tabPayables' : 'parties.tabAllSuppliers')}
            </Button>
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', flex: 1 }}>
          {showing.length === 0 ? (
            <EmptyState message={t(norm ? 'parties.noSupplierMatches' : 'parties.noSuppliers')} />
          ) : (
            showing.map((r) => (
              <LedgerCard
                key={r.id}
                name={r.name}
                balance={r.balance}
                type="supplier"
                phone={r.phone ?? undefined}
                onAction={() => setPayFor(r.id)}
                onClick={() => select(r.id)}
              />
            ))
          )}
        </div>
        <Button variant="secondary" onClick={() => setNewOpen(true)}>
          {t('parties.newSupplier')}
        </Button>
      </aside>
      {newOpen && (
        <NewSupplierModal
          open
          onClose={() => setNewOpen(false)}
          onCreated={(id) => { select(id); setToast(t('parties.supplierCreated')) }}
        />
      )}
      {purchaseOpen && <NewPurchaseModal open onClose={() => setPurchaseOpen(false)} />}
      {payFor != null && <PayModal supplierId={payFor} open onClose={() => setPayFor(null)} />}
      {toast && (
        <div style={{ position: 'fixed', insetInlineStart: 24, bottom: 24, zIndex: 60 }}>
          <Toast tone="success" title={toast} onClose={() => setToast(null)} />
        </div>
      )}
    </div>
  )
}
