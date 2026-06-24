import { StatCard, MoneyAmount } from '../../components'
import { t, formatDateTime } from '../../i18n'
import { trpc } from '../../lib/trpc'
import type { ExpenseCategory } from '../../stores/expenses'
import { ExpenseEntry } from './ExpenseEntry'

export function ExpensesScreen() {
  // listMovements input is { filter?: string } — filter omitted returns all movements.
  // Client-side: keep only expense movements on the open day (dayCloseId == null).
  // Loose == null matches both null and undefined, so test mocks without dayCloseId are included.
  const { data: moves = [] } = trpc.cash.listMovements.useQuery({})
  const todays = moves.filter((m) => m.type === 'expense' && m.dayCloseId == null)
  const today = todays.reduce((s, m) => s + m.amount, 0)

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
      <section style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
        <h2
          style={{
            fontFamily: 'var(--font-ui)',
            fontSize: 'var(--text-lg)',
            fontWeight: 'var(--weight-bold)',
            color: 'var(--text-strong)',
            margin: '0 0 14px',
          }}
        >
          {t('cash.todayTitle')}
        </h2>
        <div
          style={{
            flex: 1,
            background: 'var(--surface-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
          }}
        >
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontFamily: 'var(--font-ui)',
              fontSize: 'var(--text-sm)',
            }}
          >
            <thead>
              <tr
                style={{
                  background: 'var(--surface-sunken)',
                  borderBottom: '1px solid var(--border-subtle)',
                }}
              >
                {[
                  t('cash.colTime'),
                  t('cash.colCategory'),
                  t('cash.colNote'),
                  t('cash.colAmount'),
                ].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: '10px 16px',
                      fontWeight: 'var(--weight-semibold)',
                      color: 'var(--text-muted)',
                      textAlign: 'start',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {todays.map((m) => (
                <tr
                  key={m.id}
                  style={{ borderBottom: '1px solid var(--border-subtle)' }}
                >
                  <td
                    style={{
                      padding: '12px 16px',
                      fontFamily: 'var(--font-number)',
                      color: 'var(--text-subtle)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {formatDateTime(m.createdAt)}
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--text-body)' }}>
                    {t(`cash.cat.${m.expenseCategory as ExpenseCategory}`)}
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--text-body)' }}>
                    {m.note ?? ''}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <MoneyAmount value={m.amount} tone="out" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <aside style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <ExpenseEntry />
        <StatCard
          label={t('cash.todayTotal')}
          value={today}
          money
          tone="out"
          sub={t('cash.todayTotalSub')}
        />
      </aside>
    </div>
  )
}
