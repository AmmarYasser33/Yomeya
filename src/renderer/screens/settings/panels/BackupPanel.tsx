import * as React from 'react'
import { t } from '../../../i18n'
import { Button, Toast } from '../../../components'
import { trpc } from '../../../lib/trpc'
import { registerSettingsPanel } from '../../../app/settings/registry'
import { SettingsCard } from '../../../app/settings/SettingsCard'
import { RestoreModal } from './RestoreModal'

type PillStatus = 'ok' | 'syncing' | 'stale'

const PILL_STYLE: Record<PillStatus, { bg: string; fg: string; border: string }> = {
  ok: { bg: 'var(--money-in-wash)', fg: 'var(--money-in)', border: 'var(--money-in-border)' },
  syncing: { bg: 'var(--warn-wash)', fg: 'var(--warn)', border: 'var(--warn-border)' },
  stale: { bg: 'var(--money-out-wash)', fg: 'var(--money-out)', border: 'var(--money-out-border)' },
}

const PILL_LABEL: Record<PillStatus, string> = {
  ok: t('backup.status.ok'),
  syncing: t('backup.status.syncing'),
  stale: t('backup.status.stale'),
}

function StatusPill({ status }: { status: PillStatus }): React.JSX.Element {
  const s = PILL_STYLE[status]
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      padding: '4px 12px', borderRadius: 'var(--radius-full)',
      background: s.bg, border: `1px solid ${s.border}`,
      fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)',
      fontWeight: 'var(--weight-semibold)', color: s.fg,
    }}>
      {PILL_LABEL[status]}
    </span>
  )
}

/** One destination: what it is and when it last held a copy — name/detail start, state end. */
function DestinationRow({
  name,
  detail,
  state,
  last = false,
}: {
  name: string
  detail: string
  state?: React.ReactNode
  last?: boolean
}): React.JSX.Element {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 'var(--space-4)',
        padding: 'var(--space-3) 0',
        borderBottom: last ? 'none' : '1px solid var(--border-subtle)',
      }}
    >
      <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
        <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-md)', color: 'var(--text-body)' }}>
          {name}
        </span>
        <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--text-subtle)' }}>
          {detail}
        </span>
      </span>
      {state && <span style={{ flex: 'none' }}>{state}</span>}
    </div>
  )
}

export function BackupPanel(): React.JSX.Element {
  const statusQ = trpc.backup.status.useQuery(undefined, { refetchInterval: 60_000 })
  const listQ = trpc.backup.listSnapshots.useQuery()

  const [toast, setToast] = React.useState<{ tone: 'success' | 'info'; msg: string } | null>(null)
  const [restoreOpen, setRestoreOpen] = React.useState(false)

  const snapshotNow = trpc.backup.snapshotNow.useMutation({
    onSuccess: () => {
      void statusQ.refetch()
      void listQ.refetch()
      setToast({ tone: 'success', msg: t('backup.snapshotDone') })
    },
  })
  const drillMut = trpc.backup.drill.useMutation({
    onSuccess: () => setToast({ tone: 'success', msg: t('backup.drillDone') }),
  })
  const restoreMut = trpc.backup.restore.useMutation()

  const st = statusQ.data
  const snapshots = listQ.data ?? []
  const noSnapshots = snapshots.length === 0

  const lastLocal = st?.lastTime
    ? (
        <span className="yomeya-num" style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)', color: 'var(--money-in)' }}>
          {st.lastTime}
        </span>
      )
    : (
        <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
          {t('backup.noBackupYet')}
        </span>
      )

  return (
    <SettingsCard title={t('backup.title')} aside={st && <StatusPill status={st.pillStatus} />}>
      <div>
        <DestinationRow name={t('backup.destLocal')} detail={t('backup.destLocalDetail')} state={lastLocal} />
        <DestinationRow name={t('backup.destUsb')} detail={t('backup.destUsbDetail')} />
        <DestinationRow
          name={t('backup.destDrive')}
          detail={t('backup.destDriveDetail')}
          last
          state={st && st.pending > 0 && (
            <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--warn)' }}>
              {t('backup.pendingUploads')}: <span className="yomeya-num">{st.pending}</span>
            </span>
          )}
        />
      </div>

      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center' }}>
        <Button onClick={() => snapshotNow.mutate()} disabled={snapshotNow.isPending}>
          {t('backup.snapshotNow')}
        </Button>
        <Button variant="secondary" onClick={() => drillMut.mutate()} disabled={drillMut.isPending || noSnapshots}>
          {t('backup.restoreDrill')}
        </Button>
        {noSnapshots && (
          <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--text-subtle)' }}>
            {t('backup.emptyHint')}
          </span>
        )}
      </div>

      {/* The destructive door, kept off the benign row: taking a copy and restoring one differ by
          everything, and only one of them can lose today's work. */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'var(--space-4)',
          flexWrap: 'wrap',
          paddingTop: 'var(--space-5)',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--text-subtle)', maxWidth: '46ch' }}>
          {t('backup.restoreCaution')}
        </span>
        <Button variant="secondary" onClick={() => setRestoreOpen(true)} disabled={noSnapshots}>
          {t('backup.restoreOpen')}
        </Button>
      </div>

      <RestoreModal
        open={restoreOpen}
        snapshots={snapshots}
        restore={restoreMut}
        onClose={() => setRestoreOpen(false)}
        onRestored={() => {
          setRestoreOpen(false)
          void statusQ.refetch()
          void listQ.refetch()
          setToast({ tone: 'success', msg: t('backup.restored') })
        }}
      />

      {toast && <Toast tone={toast.tone} title={toast.msg} onClose={() => setToast(null)} />}
    </SettingsCard>
  )
}

registerSettingsPanel({
  key: 'backup',
  section: 'backup',
  titleKey: 'backup.title',
  Component: BackupPanel,
})
