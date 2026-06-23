import * as React from 'react'
import { t, formatDateTime } from '../../../i18n'
import { Button } from '../../../components'
import { trpc } from '../../../lib/trpc'
import { registerSettingsPanel } from '../../../app/settings/registry'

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

type BackupManifest = {
  schemaVersion: number
  lastInvoiceNo: number
  invoiceCount: number
  lastCloseDate: string | null
  createdAt: number
}

type RestoreStep = 'idle' | 'pick' | 'preview' | 'confirmed'

export function BackupPanel(): React.JSX.Element {
  const statusQ = trpc.backup.status.useQuery(undefined, { refetchInterval: 60_000 })
  const listQ = trpc.backup.listSnapshots.useQuery()

  const snapshotNow = trpc.backup.snapshotNow.useMutation({
    onSuccess: () => {
      void statusQ.refetch()
      void listQ.refetch()
      setToast(t('backup.snapshotDone'))
    },
  })

  const restoreMut = trpc.backup.restore.useMutation()
  const drillMut = trpc.backup.drill.useMutation({
    onSuccess: () => setToast(t('backup.drillDone')),
  })

  const [restoreStep, setRestoreStep] = React.useState<RestoreStep>('idle')
  const [selectedPath, setSelectedPath] = React.useState<string | null>(null)
  const [previewManifest, setPreviewManifest] = React.useState<BackupManifest | null>(null)
  const [toast, setToast] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(id)
  }, [toast])

  const handleSnapshotNow = (): void => {
    snapshotNow.mutate()
  }

  const handleRestorePick = (path: string): void => {
    setSelectedPath(path)
    restoreMut.mutate({ path }, {
      onSuccess: (result) => {
        if ('previewed' in result) {
          setPreviewManifest(result.previewed as BackupManifest)
          setRestoreStep('preview')
        }
      },
    })
  }

  const handleRestoreConfirm = (): void => {
    if (!selectedPath) return
    restoreMut.mutate({ path: selectedPath, confirm: true }, {
      onSuccess: () => {
        setRestoreStep('confirmed')
        setToast(t('backup.restored'))
      },
    })
  }

  const handleDrill = (): void => {
    drillMut.mutate()
  }

  const st = statusQ.data
  const snapshots = listQ.data ?? []

  const rowStyle: React.CSSProperties = {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    gap: 8, padding: '10px 0', borderBottom: '1px solid var(--border-subtle)',
    fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)',
  }

  return (
    <section style={{
      display: 'flex', flexDirection: 'column', gap: 'var(--space-5)',
      maxWidth: 560, padding: 'var(--space-6)',
      background: 'var(--surface-card)',
      border: '1px solid var(--border-default)',
      borderRadius: 'var(--radius-lg)',
    }}>
      {/* header */}
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <h2 style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-lg)', fontWeight: 'var(--weight-bold)', color: 'var(--text-strong)', margin: 0 }}>
          {t('backup.title')}
        </h2>
        {st && <StatusPill status={st.pillStatus} />}
      </div>

      {/* 3 info rows */}
      <div>
        <div style={rowStyle}>
          <span style={{ color: 'var(--text-body)' }}>{t('backup.destLocal')}</span>
          <span style={{ color: 'var(--text-subtle)', fontSize: 'var(--text-xs)' }}>{t('backup.destLocalDetail')}</span>
          {st?.lastTime
            ? <span style={{ color: 'var(--money-in)', fontWeight: 'var(--weight-semibold)' }}>{st.lastTime}</span>
            : <span style={{ color: 'var(--text-muted)' }}>{t('backup.noBackupYet')}</span>}
        </div>
        <div style={rowStyle}>
          <span style={{ color: 'var(--text-body)' }}>{t('backup.destUsb')}</span>
          <span style={{ color: 'var(--text-subtle)', fontSize: 'var(--text-xs)' }}>{t('backup.destUsbDetail')}</span>
        </div>
        <div style={{ ...rowStyle, borderBottom: 'none' }}>
          <span style={{ color: 'var(--text-body)' }}>{t('backup.destDrive')}</span>
          <span style={{ color: 'var(--text-subtle)', fontSize: 'var(--text-xs)' }}>{t('backup.destDriveDetail')}</span>
          {st && st.pending > 0 && (
            <span style={{ color: 'var(--warn)', fontSize: 'var(--text-xs)' }}>
              {t('backup.pendingUploads')}: {st.pending}
            </span>
          )}
        </div>
      </div>

      {/* actions */}
      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
        <Button onClick={handleSnapshotNow} disabled={snapshotNow.isPending}>
          {t('backup.snapshotNow')}
        </Button>
        <Button
          variant="secondary"
          onClick={() => setRestoreStep('pick')}
          disabled={snapshots.length === 0}
        >
          {t('backup.restore')}
        </Button>
        <Button
          variant="secondary"
          onClick={handleDrill}
          disabled={drillMut.isPending || snapshots.length === 0}
        >
          {t('backup.restoreDrill')}
        </Button>
      </div>

      {/* pick snapshot */}
      {restoreStep === 'pick' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          <p style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--text-body)', margin: 0 }}>
            {t('backup.pickSnapshot')}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 240, overflowY: 'auto' }}>
            {snapshots.map((s) => (
              <button
                key={s.path}
                onClick={() => handleRestorePick(s.path)}
                style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '8px 12px', border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-md)', background: 'var(--surface-sunken)',
                  cursor: 'pointer', fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)',
                  color: 'var(--text-body)', textAlign: 'start',
                }}
              >
                <span style={{ color: 'var(--text-subtle)', fontSize: 'var(--text-xs)', fontFamily: 'var(--font-number)' }}>
                  {s.path.split(/[/\\]/).pop()}
                </span>
                <span style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}>
                  {formatDateTime(s.manifest.createdAt)}
                </span>
              </button>
            ))}
          </div>
          <Button variant="ghost" onClick={() => setRestoreStep('idle')}>{t('backup.preview.cancel')}</Button>
        </div>
      )}

      {/* preview manifest */}
      {restoreStep === 'preview' && previewManifest && (
        <div style={{
          display: 'flex', flexDirection: 'column', gap: 'var(--space-3)',
          padding: 'var(--space-4)', background: 'var(--surface-sunken)',
          borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)',
        }}>
          <p style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-bold)', color: 'var(--text-strong)', margin: 0 }}>
            {t('backup.preview.title')}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)' }}>
            <span>
              <span style={{ color: 'var(--text-subtle)' }}>{t('backup.preview.invoiceCount')}: </span>
              <span style={{ color: 'var(--text-body)', fontFamily: 'var(--font-number)' }}>{previewManifest.invoiceCount}</span>
            </span>
            <span>
              <span style={{ color: 'var(--text-subtle)' }}>{t('backup.preview.lastClose')}: </span>
              <span style={{ color: 'var(--text-body)' }}>{previewManifest.lastCloseDate ?? '—'}</span>
            </span>
            <span>
              <span style={{ color: 'var(--text-subtle)' }}>{t('backup.preview.createdAt')}: </span>
              <span style={{ color: 'var(--text-body)' }}>{formatDateTime(previewManifest.createdAt)}</span>
            </span>
          </div>
          <p style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-xs)', color: 'var(--money-out)', margin: 0 }}>
            {t('backup.preview.warning')}
          </p>
          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            <Button onClick={handleRestoreConfirm} disabled={restoreMut.isPending}>
              {t('backup.preview.confirm')}
            </Button>
            <Button variant="ghost" onClick={() => { setRestoreStep('idle'); setPreviewManifest(null) }}>
              {t('backup.preview.cancel')}
            </Button>
          </div>
        </div>
      )}

      {/* confirmed */}
      {restoreStep === 'confirmed' && (
        <p style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--money-in)', margin: 0 }}>
          {t('backup.restored')}
        </p>
      )}

      {/* toast */}
      {toast && (
        <p style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--money-in)', margin: 0 }}>
          {toast}
        </p>
      )}
    </section>
  )
}

registerSettingsPanel({ key: 'backup', titleKey: 'backup.title', Component: BackupPanel })
