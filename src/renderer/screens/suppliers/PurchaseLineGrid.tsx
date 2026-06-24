import { useRef, useState } from 'react'
import { Input, Button, MoneyAmount } from '../../components'
import { t, parseMoney } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { useSuppliersStore } from '../../stores/suppliers'
import type { ItemHit } from '../../../main/routers/pos'

export function PurchaseLineGrid() {
  const { lines, addLine, removeLine } = useSuppliersStore()
  const [q, setQ] = useState('')
  const [qty, setQty] = useState('')
  const [price, setPrice] = useState('')
  const [pickedId, setPickedId] = useState<number | null>(null)
  const [pickedName, setPickedName] = useState('')
  const priceWrapRef = useRef<HTMLDivElement>(null)
  const { data: hits = [] } = trpc.pos.searchItems.useQuery({ q }, { enabled: q.trim().length > 0 })

  function focusPrice() {
    const input = priceWrapRef.current?.querySelector('input')
    input?.focus()
  }

  function commit() {
    if (pickedId == null) return
    const qn = Number(qty)
    const lineTotal = parseMoney(price) * qn
    if (qn <= 0 || lineTotal <= 0) return
    addLine({ key: `${pickedId}-${Date.now()}`, itemId: pickedId, name: pickedName, qty: qn, lineTotal })
    setQ('')
    setQty('')
    setPrice('')
    setPickedId(null)
    setPickedName('')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 80px 120px', gap: 8 }}>
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('parties.colSupplier')}
        />
        <Input
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          placeholder="0"
          numeric
          onKeyDown={(e) => { if (e.key === 'Enter') focusPrice() }}
        />
        <div ref={priceWrapRef}>
          <Input
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.00"
            numeric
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
            <li key={h.itemId ?? h.variantId}>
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
                  setPickedId(h.itemId)
                  setPickedName(h.name)
                  setQ(h.name)
                }}
              >
                {h.name}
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
