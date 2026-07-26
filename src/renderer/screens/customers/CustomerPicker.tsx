import { useState, useId } from 'react'
import { useEscapeToClose } from '../../lib/useModalDismiss'
import { SearchInput, Button } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'

export function CustomerPicker({ open, onPick, onClose }: {
  open: boolean
  onPick: (id: number, name: string) => void
  onClose: () => void
}) {
  // Options list (all customers), not the debtor ledger — a new zero-balance customer must be pickable.
  const { data: rows = [] } = trpc.parties.listCustomerOptions.useQuery(undefined, { enabled: open })
  const [q, setQ] = useState('')
  const titleId = useId()
  useEscapeToClose(open, onClose)
  if (!open) return null
  const norm = q.trim()
  const filtered = rows.filter((r) => r.name.includes(norm) || (r.phone ?? '').includes(norm))
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      style={{
        position: 'fixed',
        inset: 0,
        // Above the payment modal (Radix content sits at 51) — the picker is opened from inside it
        // to attach a credit remainder to a customer, so it must stack on top to be clickable.
        zIndex: 80,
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
          width: 480,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          maxHeight: '70vh',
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
          {t('parties.pickerTitle')}
        </h3>
        <SearchInput
          label={t('parties.pickerSearch')}
          placeholder={t('parties.pickerSearch')}
          value={q}
          onQueryChange={setQ}
          autoFocus
        />
        <ul
          style={{
            listStyle: 'none',
            margin: 0,
            padding: 0,
            overflowY: 'auto',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          {filtered.map((r) => (
            <li key={r.id}>
              <button
                onClick={() => onPick(r.id, r.name)}
                style={{
                  width: '100%',
                  textAlign: 'start',
                  fontFamily: 'var(--font-ui)',
                  fontSize: 'var(--text-md)',
                  color: 'var(--text-body)',
                  background: 'var(--surface-sunken)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '10px 14px',
                  cursor: 'pointer',
                }}
              >
                {r.name}{r.phone ? ` — ${r.phone}` : ''}
              </button>
            </li>
          ))}
        </ul>
        <Button variant="secondary" onClick={onClose}>
          {t('parties.cancel')}
        </Button>
      </div>
    </div>
  )
}
