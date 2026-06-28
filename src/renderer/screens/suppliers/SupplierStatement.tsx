import { MoneyAmount } from '../../components'
import { t, formatDateTime } from '../../i18n'
import { trpc } from '../../lib/trpc'

export function SupplierStatement({ supplierId }: { supplierId: number }) {
  const { data: supplier } = trpc.parties.getSupplier.useQuery({ id: supplierId })
  const { data: lines = [] } = trpc.parties.supplierStatement.useQuery({ id: supplierId })
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h2
        style={{
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-xl)',
          fontWeight: 'var(--weight-bold)',
          color: 'var(--text-strong)',
          margin: 0,
        }}
      >
        {t('parties.statementTitle')} — {supplier?.name}
      </h2>
      <div
        style={{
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
            <tr style={{ background: 'var(--surface-sunken)' }}>
              <th style={{ padding: '10px 16px', textAlign: 'start', color: 'var(--text-muted)', fontWeight: 'var(--weight-semibold)' }}>
                {t('parties.colDate')}
              </th>
              <th style={{ padding: '10px 16px', textAlign: 'start', color: 'var(--text-muted)', fontWeight: 'var(--weight-semibold)' }}>
                {t('parties.colMove')}
              </th>
              <th style={{ padding: '10px 16px', textAlign: 'end', color: 'var(--text-muted)', fontWeight: 'var(--weight-semibold)' }}>
                {t('parties.colAmount')}
              </th>
              <th style={{ padding: '10px 16px', textAlign: 'end', color: 'var(--text-muted)', fontWeight: 'var(--weight-semibold)' }}>
                {t('parties.colOwedSupplier')}
              </th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr
                key={i}
                style={{ borderTop: '1px solid var(--border-subtle)' }}
              >
                <td style={{ padding: '12px 16px', color: 'var(--text-subtle)', fontFamily: 'var(--font-number)' }}>
                  {formatDateTime(l.ts)}
                </td>
                <td style={{ padding: '12px 16px', color: 'var(--text-body)' }}>
                  {t(l.label as any)}
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'end' }}>
                  <MoneyAmount value={l.amount} tone={l.amount < 0 ? 'in' : 'neutral'} />
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'end' }}>
                  <MoneyAmount value={l.runningBalance} tone="out" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p
        style={{
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-xs)',
          color: 'var(--text-subtle)',
          margin: 0,
        }}
      >
        {t('parties.statementFootnote')}
      </p>
    </div>
  )
}
