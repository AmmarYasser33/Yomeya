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
  MoneyAmount,
} from '../../components'
import type { QuickItem } from '../../components'
import { useBarcodeWedge } from './useBarcodeWedge'
import { ReturnModal } from './ReturnModal'
import { DiscountModal } from './DiscountModal'
import { CustomerPicker } from '../customers/CustomerPicker'
import { makeTrpcClient } from '../../lib/trpc'
import { invalidateMoney } from '../../lib/queryClient'
import type { ItemHit } from '../../../main/routers/pos'

// A single printable letter (Arabic or Latin) — the only keys that "type anywhere" routes into the
// search box. Digits are left for the (numeric) barcode wedge, which never moves focus.
const LETTER = /\p{L}/u

// True when focus is inside a text-entry control, so a global keystroke should be left alone rather
// than hijacked into the search box.
function isTypingInField(): boolean {
  const el = document.activeElement
  return (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement ||
    (el instanceof HTMLElement && el.isContentEditable)
  )
}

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
  const { lines, activeIndex, discountKind, discountValue, addLine, bumpQty, adjustQty, setPrice, setActive, setDiscount, clear } =
    useSaleStore()

  const [query, setQuery] = React.useState('')
  const [hits, setHits] = React.useState<ItemHit[]>([])
  const [highlight, setHighlight] = React.useState(0)
  const [paying, setPaying] = React.useState(false)
  const [returning, setReturning] = React.useState(false)
  const [discountOpen, setDiscountOpen] = React.useState(false)
  const [toast, setToast] = React.useState<ToastState | null>(null)
  const [quickItems, setQuickItems] = React.useState<QuickItem[]>([])
  // Customer carrying any credit remainder of the current sale (mixed/credit sale).
  const [customer, setCustomer] = React.useState<{ id: number; name: string } | null>(null)
  const [pickingCustomer, setPickingCustomer] = React.useState(false)
  // The last invoice this screen saved — enables a manual reprint. Never auto-printed.
  const [lastInvoiceId, setLastInvoiceId] = React.useState<number | null>(null)

  // The search/barcode field — focused programmatically when the cashier just starts typing.
  const searchRef = React.useRef<HTMLInputElement>(null)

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
        const tiles = await client.pos.quickItems.query()
        setQuickItems(tiles.map((it) => ({ itemId: it.itemId, name: it.name, price: it.price, costAvg: it.costAvg })))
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

  function buildDraft(split?: { paidCash: number; onCredit: number }) {
    const paidCash = split ? split.paidCash : total
    const onCredit = split ? split.onCredit : 0
    return {
      branchId: 1,
      customerId: onCredit > 0 ? customer?.id : undefined,
      onCredit,
      paidCash,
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

  // Live search: debounce the typed query and surface a results dropdown the cashier picks from —
  // no more blindly taking the first hit on Enter, and no silent zero-price line on a typo.
  React.useEffect(() => {
    const client = clientRef.current
    if (!client) return
    const q = query.trim()
    if (q === '') { setHits([]); return }
    const id = setTimeout(() => {
      client.pos.searchItems
        .query({ q })
        .then((res) => { setHits(res); setHighlight(0) })
        .catch(() => setHits([]))
    }, 180)
    return () => clearTimeout(id)
  }, [query])

  function pickHit(h: ItemHit) {
    addLine({ itemId: h.itemId, variantId: h.variantId ?? undefined, description: h.name, qty: 1, unitPrice: h.price, costAvg: h.costAvg })
    setQuery('')
    setHits([])
    setHighlight(0)
  }

  // Enter in the search box: take the highlighted result if the dropdown is already showing. If Enter
  // beats the debounce (fast typist / scanner), look the query up now and take the first match — and
  // when nothing matches, say so instead of fabricating a free line. A deliberate quick sale is the
  // dedicated button below.
  function handleSearchSubmit() {
    if (hits.length > 0) { pickHit(hits[highlight] ?? hits[0]); return }
    const client = clientRef.current
    const q = query.trim()
    if (!client || !q) return
    client.pos.searchItems
      .query({ q })
      .then((res) => {
        if (res.length > 0) pickHit(res[0])
        else flash({ tone: 'warn', title: t('pos.searchNoMatch') })
      })
      .catch(() => {/* bridge unavailable */})
  }

  function handleSearchKeys(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      // Step back within the box one level at a time — close the dropdown, then clear the query, then
      // leave the field — and never let Escape bubble to the global cancel-sale shortcut (which would
      // wipe the whole cart). stopImmediatePropagation is required: cancel-sale is a window listener,
      // so React's preventDefault alone would not stop it.
      if (hits.length > 0) setHits([])
      else if (query) setQuery('')
      else e.currentTarget.blur()
      e.preventDefault()
      e.nativeEvent.stopImmediatePropagation()
      return
    }
    if (hits.length === 0) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight((h) => Math.min(h + 1, hits.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight((h) => Math.max(h - 1, 0)) }
  }

  // Barcode wedge: a scan is precise — add the exact barcode match (or the only hit) straight away.
  function handleScan(code: string) {
    // If the search box is focused, its own Enter handler owns this input — standing down here keeps a
    // scan (or a manual Enter) from adding the item twice.
    if (document.activeElement === searchRef.current) return
    const client = clientRef.current
    const raw = code.trim()
    if (!client || !raw) return
    client.pos.searchItems
      .query({ q: raw })
      .then((res) => {
        const hit = res.find((h) => h.barcode === raw) ?? res[0]
        if (hit) pickHit(hit)
        else flash({ tone: 'warn', title: t('pos.searchNoMatch') })
      })
      .catch(() => {/* bridge unavailable */})
  }
  useBarcodeWedge(handleScan)

  function handleQuickSale() {
    addLine({ description: t('pos.quickSaleLabel'), qty: 1, unitPrice: 0 })
    flash({ tone: 'info', title: t('pos.quickSale'), message: t('pos.emptyCta') })
  }

  function cancelSale() {
    clear()
    setCustomer(null)
  }

  function handleGridPick(item: QuickItem) {
    // Carry itemId so a tile adds a real item line (deducts stock at save, and merges by itemId with
    // the same product added via search/barcode). A tile without an id falls back to a quick-sale line.
    addLine({ itemId: item.itemId, description: item.name, qty: 1, unitPrice: item.price, costAvg: item.costAvg })
  }

  async function handlePayConfirm(split: { paidCash: number; onCredit: number }) {
    setPaying(false)
    const client = clientRef.current
    if (!client) return
    // The payment modal supplies the split: paidCash goes to the drawer (never more than the total —
    // overpay is change handed back, not booked), and any shortfall is onCredit on the customer's tab.
    const draft = buildDraft(split)
    try {
      const { invoice } = await flushDraftAroundSave(
        {
          setDraft: (d) => client.pos.setDraft.mutate(d as Parameters<typeof client.pos.setDraft.mutate>[0]),
          saveSale: (d) => client.pos.saveSale.mutate(d as Parameters<typeof client.pos.saveSale.mutate>[0]),
          clearDraft: () => client.pos.clearDraft.mutate(),
        },
        draft,
      )
      invalidateMoney() // the cash part lands in the drawer — refresh the always-mounted TopBar pill
      setLastInvoiceId(invoice.id)
      clear()
      setCustomer(null)
      flash({ tone: 'success', title: t('pos.saved') })
    } catch (err: unknown) {
      const msg = appErrorMessage(err)
      flash({ tone: 'danger', title: t('common.error'), message: msg })
    }
  }

  // Manual reprint of the just-saved invoice — never automatic (many shops have no printer yet).
  // printReceipt is public, so this works in sales-only mode with no lock friction.
  async function handlePrintReceipt() {
    const client = clientRef.current
    if (!client || lastInvoiceId === null) return
    try {
      const out = await client.printing.printReceipt.mutate({ invoiceId: lastInvoiceId })
      flash(out.result.ok
        ? { tone: 'success', title: t('pos.printReceiptOk') }
        : { tone: 'danger', title: t('printing.failed') })
    } catch {
      flash({ tone: 'danger', title: t('printing.failed') })
    }
  }

  // Keyboard bindings
  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (paying || returning || discountOpen) return
      if (e.key === KEYMAP.payCash.key) { e.preventDefault(); if (lines.length) setPaying(true) }
      else if (e.key === KEYMAP.discount.key) { e.preventDefault(); setDiscountOpen(true) }
      else if (e.key === KEYMAP.quickSale.key) { e.preventDefault(); handleQuickSale() }
      else if (e.key === KEYMAP.return.key) { e.preventDefault(); setReturning(true) }
      else if (e.key === KEYMAP.cancel.key) { cancelSale() }
      // Qty steppers fire only when no text field owns focus — otherwise typing a '-' in a hyphenated
      // search would silently bump (or, at qty 1, delete) the active invoice line.
      else if (e.key === '+' && !isTypingInField()) bumpQty(1)
      else if (e.key === '-' && !isTypingInField()) bumpQty(-1)
      // Type anywhere → search: a letter pressed while nothing is focused jumps into the search box and
      // seeds the query (digits stay with the numeric barcode wedge, which never moves focus).
      else if (!e.ctrlKey && !e.metaKey && e.key.length === 1 && LETTER.test(e.key) && !isTypingInField()) {
        e.preventDefault()
        setQuery((q) => q + e.key)
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paying, returning, discountOpen, lines, discountKind])

  const invoiceRows = lines.map((l) => ({
    name: l.description ?? t('pos.quickSaleLabel'),
    qty: l.qty,
    price: l.unitPrice,
    costAvg: l.costAvg,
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
        <div style={{ flex: 1, position: 'relative' }}>
          <SearchBarcodeInput
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onSubmit={handleSearchSubmit}
            onKeyDown={handleSearchKeys}
            placeholder={t('pos.searchPlaceholder')}
            aria-expanded={hits.length > 0}
            aria-controls="sale-search-results"
          />
          {hits.length > 0 && (
            <ul
              id="sale-search-results"
              role="listbox"
              style={{
                position: 'absolute',
                insetInlineStart: 0,
                insetInlineEnd: 0,
                top: 'calc(100% + 4px)',
                zIndex: 40,
                listStyle: 'none',
                margin: 0,
                padding: 4,
                maxHeight: 320,
                overflowY: 'auto',
                background: 'var(--surface-card)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-lg)',
              }}
            >
              {hits.map((h, i) => {
                const detail = [h.size, h.color].filter(Boolean).join(' ')
                const label = detail ? `${h.name} — ${detail}` : h.name
                const outOfStock = h.qty <= 0
                return (
                  <li key={`${h.itemId}:${h.variantId ?? 'item'}`} role="option" aria-selected={i === highlight}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setHighlight(i)}
                      onClick={() => pickHit(h)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        width: '100%',
                        textAlign: 'start',
                        padding: '10px 12px',
                        border: 'none',
                        borderRadius: 'var(--radius-sm)',
                        cursor: 'pointer',
                        background: i === highlight ? 'var(--surface-sunken)' : 'transparent',
                        fontFamily: 'var(--font-ui)',
                      }}
                    >
                      <span style={{ fontSize: 'var(--text-md)', fontWeight: 'var(--weight-medium)', color: 'var(--text-strong)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {label}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, flex: 'none' }}>
                        <span style={{ fontSize: 'var(--text-xs)', color: outOfStock ? 'var(--money-out)' : 'var(--text-subtle)' }}>
                          {outOfStock ? t('pos.searchOut') : `${t('pos.searchStock')} ${h.qty}`}
                        </span>
                        <MoneyAmount value={h.price} size="sm" />
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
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
                onPriceChange={setPrice}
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
          onClick={() => setDiscountOpen(true)}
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
        <Button variant="ghost" size="lg" onClick={cancelSale}>
          {t('pos.cancel')}
        </Button>
        {lastInvoiceId !== null && (
          <Button variant="secondary" size="lg" onClick={handlePrintReceipt}>
            {t('pos.printReceipt')}
          </Button>
        )}
      </div>

      <PaymentModal
        total={total}
        open={paying}
        onConfirm={handlePayConfirm}
        onClose={() => setPaying(false)}
        customerName={customer?.name ?? null}
        onChooseCustomer={() => setPickingCustomer(true)}
        picker={pickingCustomer && (
          <CustomerPicker
            open
            onPick={(id, name) => { setCustomer({ id, name }); setPickingCustomer(false) }}
            onClose={() => setPickingCustomer(false)}
          />
        )}
      />

      <DiscountModal
        open={discountOpen}
        subtotal={subtotal}
        kind={discountKind}
        value={discountValue}
        onApply={(k, v) => { setDiscount(k, v); setDiscountOpen(false) }}
        onClear={() => { setDiscount(undefined, 0); setDiscountOpen(false) }}
        onClose={() => setDiscountOpen(false)}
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
