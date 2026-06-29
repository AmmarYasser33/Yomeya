import * as React from 'react'

export interface ReportTableProps {
  headers: React.ReactNode[]
  /** One array of cells per row, in the same column order as `headers`. */
  rows: React.ReactNode[][]
  /** Optional per-column text alignment (defaults to inline-start). */
  align?: ('start' | 'end' | 'center')[]
}

/**
 * The shared report table: hairline header rule, striped rows, generous cell padding. Wrapped in a
 * horizontal-scroll container so long names never force the page body to scroll sideways.
 */
export function ReportTable({ headers, rows, align }: ReportTableProps): React.JSX.Element {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--font-ui)' }}>
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th
                key={i}
                style={{
                  textAlign: align?.[i] ?? 'start',
                  padding: 'var(--space-3) var(--space-4)',
                  fontSize: 'var(--text-sm)',
                  fontWeight: 'var(--weight-semibold)',
                  color: 'var(--text-muted)',
                  borderBottom: '1px solid var(--border-default)',
                  whiteSpace: 'nowrap',
                }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri} style={{ background: ri % 2 === 1 ? 'var(--row-stripe)' : 'transparent' }}>
              {row.map((cell, ci) => (
                <td
                  key={ci}
                  style={{
                    textAlign: align?.[ci] ?? 'start',
                    padding: 'var(--space-3) var(--space-4)',
                    fontSize: 'var(--text-md)',
                    color: 'var(--text-body)',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
