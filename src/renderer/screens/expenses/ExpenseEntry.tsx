import { useState } from 'react'
import { Button, Input } from '../../components'
import { t, parseMoney } from '../../i18n'
import { trpc } from '../../lib/trpc'
import { invalidateMoney } from '../../lib/queryClient'
import { useExpensesStore, type ExpenseCategory } from '../../stores/expenses'

const CATEGORIES: ExpenseCategory[] = ['rent', 'electricity', 'wages', 'transport', 'other']

export function ExpenseEntry() {
  const record = trpc.cash.recordExpense.useMutation({
    onSuccess: () => {
      invalidateMoney() // expense leaves the drawer (TopBar pill) + appears in the movements ledger
      setRaw('')
      setNote('')
    },
  })
  const { category, setCategory } = useExpensesStore()
  const [raw, setRaw] = useState('')
  const [note, setNote] = useState('')
  const piastres = parseMoney(raw)

  return (
    <div
      style={{
        background: 'var(--surface-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <h3
        style={{
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-md)',
          fontWeight: 'var(--weight-bold)',
          color: 'var(--text-strong)',
          margin: 0,
        }}
      >
        {t('cash.recordExpense')}
      </h3>
      <Input
        label={t('cash.amount')}
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        numeric
        autoFocus
      />
      <div>
        <label
          style={{
            display: 'block',
            fontFamily: 'var(--font-ui)',
            fontSize: 'var(--text-sm)',
            fontWeight: 'var(--weight-semibold)',
            color: 'var(--text-body)',
            marginBottom: 8,
          }}
        >
          {t('cash.onWhat')}
        </label>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {CATEGORIES.map((c) => (
            <Button
              key={c}
              variant={category === c ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setCategory(c)}
            >
              {t(`cash.cat.${c}` as const)}
            </Button>
          ))}
        </div>
      </div>
      <Input
        label={t('cash.noteOptional')}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={t('cash.notePlaceholder')}
      />
      <Button
        variant="success"
        fullWidth
        disabled={piastres <= 0 || record.isPending}
        onClick={() =>
          record.mutate({ amount: piastres, category, note: note.trim() || undefined })
        }
      >
        {t('cash.saveExpense')}
      </Button>
    </div>
  )
}
