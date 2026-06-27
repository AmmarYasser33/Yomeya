import { useRef, useState } from 'react'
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
  const priceWrapRef = useRef<HTMLDivElement>(null)
  const { data: hits = [] } = trpc.pos.searchItems.useQuery({ q }, { enabled: q.trim().length > 0 })

  function focusPrice() {
    const input = priceWrapRef.current?.querySelector('input')
    input?.focus()
  }

  function commit() {
    if (picked == null) return
    const qn = Number(qty)
    const lineTotal = parseMoney(price) * qn
    if (qn <= 0 || lineTotal <= 0) return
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
        {[t('parties.gridItem'), t('parties.gridQty'), t('parties.gridLineTotal')].map((h) => (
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
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('parties.searchItem')}
          aria-label={t('parties.gridItem')}
        />
        <Input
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
            aria-label={t('parties.gridLineTotal')}
            onKeyDown={(e) => { if (e.key === 'Enter') commit() }}
          />
        </div>
      </div>
      {q.trim().length > 0 && hits.length > 0 && (
        <ul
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
          {hits.map((h: ItemHit) => (
            <li key={h.variantId ?? h.itemId}>
              <button
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'right',
                  padding: '8px 12px',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-ui)',
                  fontSize: 'var(--text-md)',
                  color: 'var(--text-strong)',
                }}
                onClick={() => {
                  const label = hitLabel(h)
                  setPicked({
                    itemId: h.kind === 'variant' ? null : h.itemId,
                    variantId: h.kind === 'variant' ? h.variantId : null,
                    label,
                  })
                  setQ(label)
                }}
              >
                {hitLabel(h)}
              </button>
            </li>
          ))}
        </ul>
      )}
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
