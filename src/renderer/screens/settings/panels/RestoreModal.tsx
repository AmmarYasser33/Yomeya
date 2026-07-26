import * as React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { t, formatDateTime } from '../../../i18n'
import { Button } from '../../../components'
import { appErrorMessage } from '../../../lib/appError'

export interface BackupManifest {
  schemaVersion: number
  lastInvoiceNo: number
  invoiceCount: number
  lastCloseDate: string | null
  createdAt: number
}

export interface SnapshotRow {
  path: string
  manifest: BackupManifest
}

interface RestoreMutation {
  mutateAsync: (input: { path: string; confirm?: boolean }) => Promise<unknown>
  isPending?: boolean
}

/**
 * The one action in settings that overwrites the live book, so it gets what the benign actions do not:
 * its own protected focus, an explicit pick, a manifest preview of what is about to replace today, and
 * a red confirm. Two deliberate steps, no accidental click.
 */
export function RestoreModal({
  open,
  snapshots,
  restore,
  onClose,
  onRestored,
}: {
  open: boolean
  snapshots: SnapshotRow[]
  restore: RestoreMutation
  onClose: () => void
  onRestored: () => void
}): React.JSX.Element {
  const [selected, setSelected] = React.useState<SnapshotRow | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  function reset(): void {
    setSelected(null)
    setError(null)
  }

  async function pick(row: SnapshotRow): Promise<void> {
    setError(null)
    try {
      // The dry run returns the manifest without touching the live DB.
      await restore.mutateAsync({ path: row.path })
      setSelected(row)
    } catch (e) {
      setError(appErrorMessage(e))
    }
  }

  async function confirm(): Promise<void> {
    if (!selected) return
    setError(null)
    try {
      await restore.mutateAsync({ path: selected.path, confirm: true })
      reset()
      onRestored()
    } catch (e) {
      setError(appErrorMessage(e))
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) { reset(); onClose() } }}>
      <Dialog.Portal>
        <Dialog.Overlay style={{ position: 'fixed', inset: 0, background: 'var(--overlay-scrim)', zIndex: 50 }} />
        <Dialog.Content
          style={{
            position: 'fixed',
            top: '50%',
            // Physical left, never the logical inset — under dir=rtl the logical property resolves to
            // `right` and will not compose with translate(-50%, -50%).
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: 520,
            maxWidth: '92vw',
            background: 'var(--surface-card)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: 'var(--shadow-modal)',
            overflow: 'hidden',
            zIndex: 51,
            direction: 'rtl',
          }}
        >
          <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid var(--border-subtle)' }}>
            <Dialog.Title
              style={{
                fontFamily: 'var(--font-ui)',
                fontSize: 'var(--text-xl)',
                fontWeight: 'var(--weight-bold)',
                color: 'var(--text-strong)',
                margin: 0,
              }}
            >
              {selected ? t('backup.preview.title') : t('backup.restoreHeading')}
            </Dialog.Title>
            <Dialog.Description
              style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--text-muted)', marginTop: 4 }}
            >
              {selected ? t('backup.preview.warning') : t('backup.pickSnapshot')}
            </Dialog.Description>
          </div>

          <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            {!selected && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', maxHeight: 300, overflowY: 'auto' }}>
                {snapshots.map((row) => (
                  <button
                    key={row.path}
                    type="button"
                    onClick={() => { void pick(row) }}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 'var(--space-3)',
                      minHeight: 'var(--control-md)',
                      padding: '0 var(--space-4)',
                      border: '1px solid var(--border-default)',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--surface-sunken)',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-ui)',
                      fontSize: 'var(--text-sm)',
                      color: 'var(--text-body)',
                      textAlign: 'start',
                    }}
                  >
                    <span>{formatDateTime(row.manifest.createdAt)}</span>
                    <span className="yomeya-num" style={{ color: 'var(--text-muted)' }}>
                      {row.manifest.invoiceCount}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {selected && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--space-2)',
                  padding: 'var(--space-4)',
                  background: 'var(--surface-sunken)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  fontFamily: 'var(--font-ui)',
                  fontSize: 'var(--text-sm)',
                }}
              >
                <PreviewRow label={t('backup.preview.createdAt')} value={formatDateTime(selected.manifest.createdAt)} />
                <PreviewRow label={t('backup.preview.invoiceCount')} value={String(selected.manifest.invoiceCount)} numeric />
                <PreviewRow label={t('backup.preview.lastClose')} value={selected.manifest.lastCloseDate ?? '—'} />
              </div>
            )}

            {error && (
              <p role="status" style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--warn)' }}>
                {error}
              </p>
            )}
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-3)', padding: '0 24px 22px' }}>
            <Button variant="secondary" size="lg" style={{ flex: 1 }} onClick={() => { reset(); onClose() }}>
              {t('backup.preview.cancel')}
            </Button>
            {selected && (
              <Button
                variant="danger"
                size="lg"
                style={{ flex: 2 }}
                disabled={restore.isPending}
                onClick={() => { void confirm() }}
              >
                {t('backup.preview.confirm')}
              </Button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function PreviewRow({ label, value, numeric = false }: { label: string; value: string; numeric?: boolean }): React.JSX.Element {
  return (
    <span style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
      <span style={{ color: 'var(--text-subtle)' }}>{label}</span>
      <span className={numeric ? 'yomeya-num' : undefined} style={{ color: 'var(--text-body)', fontWeight: 'var(--weight-semibold)' }}>
        {value}
      </span>
    </span>
  )
}
