import * as React from 'react'
import { t } from '../../i18n'
import { Badge, BackupPill } from '../../components'
import { trpc } from '../../lib/trpc'
import type { SettingsSectionKey } from '../../app/settings/registry'
import { UPDATE_STATE_LABEL, type UpdateState } from './updateState'

/**
 * The answer to the screen's one question — «بياناتي في أمان؟» — before the owner clicks anything:
 * is my book backed up, is the program mine, is it current. Each chip jumps to the section that owns
 * it, so the color is an errand, never decoration.
 */
function Chip({
  onClick,
  children,
}: {
  onClick: () => void
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: 0,
        border: 'none',
        background: 'transparent',
        // Inline radius so the focus ring hugs the pill instead of base.css's default 6px.
        borderRadius: 'var(--radius-full)',
        cursor: 'pointer',
      }}
    >
      {children}
    </button>
  )
}

export function SafetyStrip({
  onOpenSection,
}: {
  onOpenSection: (section: SettingsSectionKey) => void
}): React.JSX.Element {
  const backup = trpc.backup.status.useQuery(undefined, { refetchInterval: 60_000 })
  const license = trpc.license.status.useQuery()
  const trial = trpc.license.trialState.useQuery()
  const updater = trpc.updater.status.useQuery()

  const daysLeft = trial.data?.daysLeft ?? 0
  const updateState: UpdateState = (updater.data?.state as UpdateState | undefined) ?? 'idle'

  // Trial urgency mirrors the activation screen: calm above 5 days, amber inside it, red on the last.
  const licenseChip = license.data?.activated
    ? { tone: 'success' as const, label: t('settings.safety.licensed') }
    : license.data?.mode === 'readonly'
      ? { tone: 'danger' as const, label: t('settings.safety.trialEnded') }
      : {
          tone: daysLeft <= 1 ? ('danger' as const) : daysLeft <= 5 ? ('warn' as const) : ('brand' as const),
          label: t('license.daysLeft').replace('{n}', String(daysLeft)),
        }

  return (
    <div
      role="group"
      aria-label={t('settings.safety.groupLabel')}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-4)',
        flexWrap: 'wrap',
        padding: 'var(--space-4) var(--space-5)',
        background: 'var(--surface-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <span
        style={{
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-sm)',
          fontWeight: 'var(--weight-semibold)',
          color: 'var(--text-muted)',
        }}
      >
        {t('settings.safety.groupLabel')}
      </span>

      <Chip onClick={() => onOpenSection('backup')}>
        <BackupPill status={backup.data?.pillStatus ?? 'ok'} time={backup.data?.lastTime ?? undefined} />
      </Chip>

      <Chip onClick={() => onOpenSection('program')}>
        <Badge tone={licenseChip.tone}>{licenseChip.label}</Badge>
      </Chip>

      <Chip onClick={() => onOpenSection('program')}>
        <Badge tone={updateState === 'idle' ? 'success' : updateState === 'error' ? 'warn' : 'brand'}>
          {t(UPDATE_STATE_LABEL[updateState])}
        </Badge>
      </Chip>
    </div>
  )
}
