import * as React from 'react'
import { t } from '../../i18n'

export interface BackupPillProps {
  /** ok = calm green, syncing = amber, stale = red nudge. */
  status?: 'ok' | 'syncing' | 'stale'
  /** Human-readable time string supplied by the caller. */
  time?: string
  style?: React.CSSProperties
}

interface PillSpec {
  glyph: string
  label: string
  bg: string
  fg: string
  border: string
}

function specFor(status: NonNullable<BackupPillProps['status']>): PillSpec {
  const map: Record<NonNullable<BackupPillProps['status']>, PillSpec> = {
    ok: {
      glyph: '✅',
      label: t('components.backupPill.ok'),
      bg: 'var(--money-in-wash)',
      fg: 'var(--money-in)',
      border: 'var(--money-in-border)',
    },
    syncing: {
      glyph: '↻',
      label: t('components.backupPill.syncing'),
      bg: 'var(--warn-wash)',
      fg: 'var(--warn)',
      border: 'var(--warn-border)',
    },
    stale: {
      glyph: '⚠️',
      label: t('components.backupPill.stale'),
      bg: 'var(--money-out-wash)',
      fg: 'var(--money-out)',
      border: 'var(--money-out-border)',
    },
  }
  return map[status]
}

export function BackupPill({ status = 'ok', time, style = {} }: BackupPillProps): React.JSX.Element {
  const s = specFor(status)
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        padding: '7px 14px',
        borderRadius: 'var(--radius-full)',
        background: s.bg,
        border: `1px solid ${s.border}`,
        fontFamily: 'var(--font-ui)',
        fontSize: 'var(--text-sm)',
        fontWeight: 'var(--weight-semibold)',
        color: s.fg,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      <span aria-hidden="true" style={{ fontSize: '1em', lineHeight: 1 }}>
        {s.glyph}
      </span>
      <span>{s.label}:</span>
      {time && (
        <span style={{ fontFamily: 'var(--font-number)', fontWeight: 'var(--weight-medium)', color: 'var(--text-body)' }}>
          {time}
        </span>
      )}
    </span>
  )
}
