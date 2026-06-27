import * as React from 'react'
import { useSaleStore } from '../../stores/sale'
import { invoiceSubtotal, discountAmount } from '../../../main/lib/sale-math'
import { t } from '../../i18n'
import { appErrorMessage } from '../../lib/appError'
import { KEYMAP } from '../../../main/lib/keymap'
import {
  SearchBarcodeInput,
  InvoiceTable,
  TotalPanel,
  QuickGrid,
  PaymentModal,
  EmptyState,
  Toast,
  Button,
} from '../../components'
import type { QuickItem } from '../../components'
import { useBarcodeWedge } from './useBarcodeWedge'
import { ReturnModal } from './ReturnModal'
import { makeTrpcClient } from '../../lib/trpc'

// ---------------------------------------------------------------------------
// Exported pure helper — unit-tested in sale.test.tsx
// ---------------------------------------------------------------------------

export interface DraftOps {
  setDraft: (d: unknown) => Promise<void>
  saveSale: (d: unknown) => Promise<{ invoice: { id: number } }>
  clearDraft: () => Promise<void>
}

export async function flushDraftAroundSave(
  ops: DraftOps,
  draft: unknown,
): Promise<{ invoice: { id: number } }> {
  await ops.setDraft(draft)      // flush any pending debounce so the draft can't outlive the sale
  const res = await ops.saveSale(draft)
  await ops.clearDraft()         // the sale is committed; drop the resumable draft
  return res
}

// ---------------------------------------------------------------------------
// Toast state helper
// ---------------------------------------------------------------------------

interface ToastState {
  tone: 'success' | 'warn' | 'danger' | 'info'
  title: string
  message?: string
}

// ---------------------------------------------------------------------------
// SaleScreen
// ---------------------------------------------------------------------------

export function SaleScreen(): React.JSX.Element {
  const { lines, activeIndex, discountKind, discountValue, addLine, bumpQty, adjustQty, setActive, setDiscount, clear } =
    useSaleStore()

  const [query, setQuery] = React.useState('')
  const [paying, setPaying] = React.useState(false)
  const [returning, setReturning] = React.useState(false)
  const [toast, setToast] = React.useState<ToastState | null>(null)
  const [quickItems, setQuickItems] = React.useState<QuickItem[]>([])

  const subtotal = invoiceSubtotal(lines)
  const discount = discountKind && discountValue
    ? discountAmount(subtotal, discountKind, discountValue)
    : 0
  const total = Math.max(0, subtotal - discount)
  const itemCount = lines.reduce((s, l) => s + l.qty, 0)

  // Stable tRPC vanilla client — never changes after mount
  const clientRef = React.useRef<ReturnType<typeof makeTrpcClient> | null>(null)
  if (clientRef.current === null) {
    try { clientRef.current = makeTrpcClient() } catch { /* no bridge in jsdom */ }
  }

  const flash = (t: ToastState) => {
    setToast(t)
    const id = window.setTimeout(() => setToast(null), 3200)
    return id
  }

  // On mount: rehydrate draft and fetch quick-grid items
  React.useEffect(() => {
    const client = clientRef.current
    if (!client) return
    ;(async () => {
      try {
        const draft = await client.pos.getDraft.query()
        if (draft && draft.lines.length > 0) {
          // Rehydrate only when the store is empty (avoid clobbering an in-progress sale)
          if (useSaleStore.getState().lines.length === 0) {
            draft.lines.forEach((l) =>
              addLine({
                itemId: l.itemId,
                variantId: l.variantId,
                description: l.description,
                qty: l.qty,
                unitPrice: l.unitPrice,
              }),
            )
          }
        }
      } catch { /* IPC unavailable in test/jsdom */ }
    })()
    ;(async () => {
      try {
        const hits = await client.pos.searchItems.query({ q: '' })
        setQuickItems(hits.slice(0, 12).map((h) => ({ name: h.name, price: h.price })))
      } catch { /* IPC unavailable in test/jsdom */ }
    })()
  }, [addLine])

  // Debounced draft save — 500ms
  const draftTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  React.useEffect(() => {
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current)
    if (lines.length === 0) return
    draftTimerRef.current = setTimeout(() => {
      const client = clientRef.current
      if (!client) return
      const draft = buildDraft()
      client.pos.setDraft.mutate(draft).catch(() => {/* bridge unavailable */})
    }, 500)
    return () => {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, discountKind, discountValue])

  function buildDraft() {
    return {
      branchId: 1,
      onCredit: 0,
      paidCash: total,
      discountKind: discountKind ?? undefined,
      discountValue: discountValue > 0 ? discountValue : undefined,
      lines: lines.map((l) => ({
        itemId: l.itemId,
        variantId: l.variantId,
        description: l.description ?? t('pos.quickSaleLabel'),
        qty: l.qty,
        unitPrice: l.unitPrice,
      })),
    }
  }

  // Barcode wedge
  useBarcodeWedge((code) => {
    handleSearch(code)
  })

  function handleSearch(val: string) {
    const client = clientRef.current
    if (!client || !val.trim()) return
    ;(async () => {
      try {
        const hits = await client.pos.searchItems.query({ q: val.trim() })
        if (hits.length > 0) {
          const h = hits[0]
          addLine({ itemId: h.itemId, variantId: h.variantId ?? undefined, description: h.name, qty: 1, unitPrice: h.price, costAvg: h.costAvg })
          setQuery('')
        } else {
          handleQuickSale()
        }
      } catch {
        handleQuickSale()
      }
    })()
  }

  function handleQuickSale() {
    addLine({ description: t('pos.quickSaleLabel'), qty: 1, unitPrice: 0 })
    flash({ tone: 'info', title: t('pos.quickSale'), message: t('pos.emptyCta') })
  }

  function handleGridPick(item: QuickItem) {
    addLine({ description: item.name, qty: 1, unitPrice: item.price })
  }

  async function handlePayConfirm() {
    setPaying(false)
    const client = clientRef.current
    if (!client) return
    // paidCash is the amount DUE (buildDraft sets it to total). Cash tendered above the total is
    // change handed back to the customer — recording it would unbalance the sale (paidCash must
    // equal total when onCredit is 0) and the drawer would overstate by the change.
    const draft = buildDraft()
    try {
      await flushDraftAroundSave(
        {
          setDraft: (d) => client.pos.setDraft.mutate(d as Parameters<typeof client.pos.setDraft.mutate>[0]),
          saveSale: (d) => client.pos.saveSale.mutate(d as Parameters<typeof client.pos.saveSale.mutate>[0]),
          clearDraft: () => client.pos.clearDraft.mutate(),
        },
        draft,
      )
      clear()
      flash({ tone: 'success', title: t('pos.saved') })
    } catch (err: unknown) {
      const msg = appErrorMessage(err)
      flash({ tone: 'danger', title: t('common.error'), message: msg })
    }
  }

  // Keyboard bindings
  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (paying || returning) return
      if (e.key === KEYMAP.payCash.key) { e.preventDefault(); if (lines.length) setPaying(true) }
      else if (e.key === KEYMAP.discount.key) { e.preventDefault(); setDiscount(discountKind ? undefined : 'percent', 5) }
      else if (e.key === KEYMAP.quickSale.key) { e.preventDefault(); handleQuickSale() }
      else if (e.key === KEYMAP.return.key) { e.preventDefault(); setReturning(true) }
      else if (e.key === KEYMAP.cancel.key) { clear() }
      else if (e.key === '+') bumpQty(1)
      else if (e.key === '-') bumpQty(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paying, returning, lines, discountKind])

  const invoiceRows = lines.map((l) => ({
    name: l.description ?? t('pos.quickSaleLabel'),
    qty: l.qty,
    price: l.unitPrice,
  }))

  return (
    <div
      dir="rtl"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        padding: 24,
        gap: 16,
        boxSizing: 'border-box',
      }}
    >
      {/* Screen title (h2 — the single page h1 is the TopBar question) */}
      <h2
        style={{
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--weight-bold)',
          color: 'var(--text-strong)',
          margin: 0,
        }}
      >
        {t('pos.title')}
      </h2>

      {/* Search + quick sale */}
      <div style={{ display: 'flex', gap: 12 }}>
        <SearchBarcodeInput
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onSubmit={handleSearch}
          placeholder={t('pos.searchPlaceholder')}
          style={{ flex: 1 }}
        />
        <Button variant="secondary" size="md" fKey={KEYMAP.quickSale.key} onClick={handleQuickSale}>
          {t('pos.quickSale')}
        </Button>
      </div>

      {/* Main grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '300px 1fr',
          gap: 16,
          flex: 1,
          minHeight: 0,
        }}
      >
        {/* Quick grid rail */}
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <span
            style={{
              fontFamily: 'var(--font-ui)',
              fontSize: 'var(--text-sm)',
              fontWeight: 'var(--weight-bold)',
              color: 'var(--text-muted)',
              marginBottom: 8,
            }}
          >
            {t('pos.items')}
          </span>
          <div style={{ overflowY: 'auto', paddingInlineEnd: 4 }}>
            <QuickGrid items={quickItems} columns={2} onPick={handleGridPick} />
          </div>
        </div>

        {/* Invoice column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
            {lines.length > 0 ? (
              <InvoiceTable
                rows={invoiceRows}
                activeIndex={activeIndex}
                onRowClick={setActive}
                onQtyChange={adjustQty}
              />
            ) : (
              <div
                style={{
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'var(--surface-card)',
                  border: '1px dashed var(--border-default)',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                <EmptyState title={t('pos.empty')} message={t('pos.emptyCta')} />
              </div>
            )}
          </div>
          <TotalPanel total={total} itemCount={itemCount} discount={discount > 0 ? discount : undefined} />
        </div>
      </div>

      {/* F-key action bar */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <Button
          variant="success"
          size="lg"
          fKey={KEYMAP.payCash.key}
          onClick={() => lines.length > 0 && setPaying(true)}
          style={{ flex: 2 }}
        >
          {t('pos.payCash')}
        </Button>
        <Button
          variant="secondary"
          size="lg"
          fKey={KEYMAP.discount.key}
          onClick={() => setDiscount(discountKind ? undefined : 'percent', 5)}
          style={{ flex: 1 }}
        >
          {t('pos.discount')}
        </Button>
        <Button
          variant="secondary"
          size="lg"
          fKey={KEYMAP.return.key}
          onClick={() => setReturning(true)}
          style={{ flex: 1 }}
        >
          {t('pos.return')}
        </Button>
        <Button variant="ghost" size="lg" onClick={clear}>
          {t('pos.cancel')}
        </Button>
      </div>

      <PaymentModal
        total={total}
        open={paying}
        onConfirm={handlePayConfirm}
        onClose={() => setPaying(false)}
      />

      <ReturnModal
        open={returning}
        onClose={() => setReturning(false)}
        onDone={() => {
          setReturning(false)
          flash({ tone: 'info', title: t('pos.savedReturn') })
        }}
      />

      {toast && (
        <div style={{ position: 'fixed', insetInlineStart: 24, bottom: 24, zIndex: 60 }}>
          <Toast
            tone={toast.tone}
            title={toast.title}
            message={toast.message}
            onClose={() => setToast(null)}
          />
        </div>
      )}
    </div>
  )
}
