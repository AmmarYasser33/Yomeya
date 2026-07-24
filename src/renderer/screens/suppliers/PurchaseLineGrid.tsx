import { useRef, useState, type KeyboardEvent } from 'react'
import { Input, Button, MoneyAmount } from '../../components'
import { t, parseMoney } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { useSuppliersStore } from '../../stores/suppliers'
import type { ItemHit } from '../../../main/routers/pos'

// A variant hit carries only its parent's name, so show its size/color too — otherwise two variants
// of one model are indistinguishable in the picker (and you could only ever buy the first-listed one).
function hitLabel(h: ItemHit): string {
  return h.kind === 'variant' ? [h.name, h.size, h.color].filter(Boolean).join(' ') : h.name
}

type PickedTarget = { itemId: number | null; variantId: number | null; label: string }

export function PurchaseLineGrid() {
  const { lines, addLine, removeLine } = useSuppliersStore()
  const [q, setQ] = useState('')
  const [qty, setQty] = useState('')
  const [price, setPrice] = useState('')
  const [picked, setPicked] = useState<PickedTarget | null>(null)
  const [highlight, setHighlight] = useState(0)
  const [dismissed, setDismissed] = useState(false)
  const priceWrapRef = useRef<HTMLDivElement>(null)
  const qtyRef = useRef<HTMLInputElement>(null)
  const { data: hits = [] } = trpc.pos.searchItems.useQuery({ q }, { enabled: q.trim().length > 0 })

  // Suggestions are open while there is a query with matches the user has not dismissed (Escape) or just
  // picked. A pick sets `dismissed`; any keystroke clears it — so even items sharing an exact name stay
  // reachable (retyping re-opens the list), which a label-equality guard would have locked out.
  const showList = q.trim().length > 0 && hits.length > 0 && !dismissed

  function focusPrice() {
    const input = priceWrapRef.current?.querySelector('input')
    input?.focus()
  }

  // Pick a search hit into the staging inputs, then jump to the quantity so the item → qty → price flow
  // continues on the keyboard. Shared by a mouse click and by Enter on the highlighted row.
  function pick(h: ItemHit) {
    const label = hitLabel(h)
    setPicked({
      itemId: h.kind === 'variant' ? null : h.itemId,
      variantId: h.kind === 'variant' ? h.variantId : null,
      label,
    })
    setQ(label)
    setHighlight(0)
    setDismissed(true)
    qtyRef.current?.focus()
  }

  // Keyboard-drive the suggestion list: ↑/↓ move the highlight, Enter takes it. Escape steps back inside
  // the box (close the list, then clear the query) and must not bubble to the modal's window-level Escape
  // — which would close the whole invoice — so it stops immediate propagation like the POS search box.
  function handleSearchKeys(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      if (showList) setDismissed(true)
      else if (q) setQ('')
      else return
      e.preventDefault()
      e.nativeEvent.stopImmediatePropagation()
      return
    }
    if (!showList) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight((h) => Math.min(h + 1, hits.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight((h) => Math.max(h - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); pick(hits[highlight] ?? hits[0]) }
  }

  const qn = Number(qty)
  const lineTotal = parseMoney(price) * qn
  // Only commit while the staged pick still matches what the search box shows — retyping a different
  // query without re-picking must not book the previously staged (now stale) item.
  const canAdd = picked != null && picked.label === q && qn > 0 && lineTotal > 0

  function commit() {
    if (picked == null || qn <= 0 || lineTotal <= 0) return
    const targetKey = picked.variantId != null ? `v${picked.variantId}` : `i${picked.itemId}`
    addLine({ key: `${targetKey}-${Date.now()}`, itemId: picked.itemId, variantId: picked.variantId, name: picked.label, qty: qn, lineTotal })
    setQ('')
    setQty('')
    setPrice('')
    setPicked(null)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 120px', gap: 8 }}>
        {[t('parties.gridItem'), t('parties.gridQty'), t('parties.gridUnitPrice')].map((h) => (
          <span
            key={h}
            style={{
              fontFamily: 'var(--font-ui)',
              fontSize: 'var(--text-xs)',
              fontWeight: 'var(--weight-semibold)',
              color: 'var(--text-muted)',
            }}
          >
            {h}
          </span>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 120px', gap: 8 }}>
        <Input
          value={q}
          onChange={(e) => { setQ(e.target.value); setHighlight(0); setDismissed(false) }}
          onKeyDown={handleSearchKeys}
          placeholder={t('parties.searchItem')}
          aria-label={t('parties.gridItem')}
          role="combobox"
          aria-expanded={showList}
          aria-controls="purchase-search-results"
          aria-activedescendant={showList ? `purchase-opt-${highlight}` : undefined}
        />
        <Input
          ref={qtyRef}
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          placeholder="0"
          numeric
          aria-label={t('parties.gridQty')}
          onKeyDown={(e) => { if (e.key === 'Enter') focusPrice() }}
        />
        <div ref={priceWrapRef}>
          <Input
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.00"
            numeric
            aria-label={t('parties.gridUnitPrice')}
            onKeyDown={(e) => { if (e.key === 'Enter') commit() }}
          />
        </div>
      </div>
      {showList && (
        <ul
          id="purchase-search-results"
          role="listbox"
          style={{
            listStyle: 'none',
            margin: 0,
            padding: 0,
            background: 'var(--surface-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          {hits.map((h: ItemHit, i) => (
            <li key={h.variantId ?? h.itemId} id={`purchase-opt-${i}`} role="option" aria-selected={i === highlight}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setHighlight(i)}
                onClick={() => pick(h)}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'right',
                  padding: '8px 12px',
                  background: i === highlight ? 'var(--surface-sunken)' : 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-ui)',
                  fontSize: 'var(--text-md)',
                  color: 'var(--text-strong)',
                }}
              >
                {hitLabel(h)}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
        <Button variant="primary" size="sm" disabled={!canAdd} onClick={commit}>
          {t('parties.addLine')}
        </Button>
      </div>
      {lines.length > 0 && (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            {lines.map((l) => (
              <tr key={l.key} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td
                  style={{
                    padding: '6px 4px',
                    fontFamily: 'var(--font-ui)',
                    fontSize: 'var(--text-sm)',
                    color: 'var(--text-body)',
                  }}
                >
                  {l.name}
                </td>
                <td
                  style={{
                    padding: '6px 4px',
                    fontFamily: 'var(--font-number)',
                    fontSize: 'var(--text-sm)',
                    color: 'var(--text-muted)',
                    textAlign: 'center',
                  }}
                >
                  {l.qty}
                </td>
                <td style={{ padding: '6px 4px', textAlign: 'left' }}>
                  <MoneyAmount value={l.lineTotal} tone="neutral" />
                </td>
                <td style={{ padding: '6px 4px' }}>
                  <Button variant="ghost" onClick={() => removeLine(l.key)}>
                    {t('parties.cancel')}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
