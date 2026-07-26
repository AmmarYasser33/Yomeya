import { t } from '../../../i18n'
import { Badge, Button } from '../../../components'
import { trpc } from '../../../lib/trpc'
import { appErrorMessage } from '../../../lib/appError'
import { registerSettingsPanel } from '../../../app/settings/registry'
import { SettingsCard } from '../../../app/settings/SettingsCard'
import { UPDATE_STATE_LABEL, type UpdateState } from '../updateState'

export function updatePollInterval(state: string | undefined, downloadPending: boolean): 500 | false {
  return state === 'downloading' || downloadPending ? 500 : false
}

export function UpdatePanel() {
  const utils = trpc.useUtils()
  const check = trpc.updater.check.useMutation({ onSuccess: () => utils.updater.status.invalidate() })
  const download = trpc.updater.download.useMutation({ onSuccess: () => utils.updater.status.invalidate() })
  const install = trpc.updater.install.useMutation()
  const status = trpc.updater.status.useQuery(undefined, {
    refetchInterval: (q) => updatePollInterval(q.state.data?.state, download.isPending),
  })

  const state: UpdateState = status.data?.state ?? 'idle'
  const actionError = check.error ?? download.error ?? install.error
  const progress = status.data?.progress ?? 0

  return (
    <SettingsCard
      title={t('updater.title')}
      aside={
        <Badge tone={state === 'idle' ? 'success' : state === 'error' ? 'warn' : 'brand'}>
          {t(UPDATE_STATE_LABEL[state])}
        </Badge>
      }
    >
      {state === 'available' && status.data?.version && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
            {t('updater.newVersion')}
          </span>
          <span className="yomeya-num" dir="ltr" style={{ fontSize: 'var(--text-md)', fontWeight: 'var(--weight-bold)', color: 'var(--text-strong)' }}>
            {status.data.version}
          </span>
        </div>
      )}

      {state === 'downloading' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <div
            role="progressbar"
            aria-label={t('updater.state_downloading')}
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            style={{
              position: 'relative',
              flex: 1,
              height: 8,
              borderRadius: 'var(--radius-full)',
              background: 'var(--surface-sunken)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'var(--brand)',
                // scaleX rather than width: animating a layout property thrashes layout on every poll.
                // The origin is the right edge — the reading start under RTL — so the bar fills from it.
                transform: `scaleX(${progress / 100})`,
                transformOrigin: 'right',
                transition: 'transform var(--duration-base) var(--ease-standard)',
              }}
            />
          </div>
          <span className="yomeya-num" style={{ fontSize: 'var(--text-md)', fontWeight: 'var(--weight-bold)', color: 'var(--text-strong)' }}>
            {progress}%
          </span>
        </div>
      )}

      {state === 'downloaded' && (
        <p style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--money-in)' }}>
          {t('updater.snapshotFirst')}
        </p>
      )}

      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
        <Button variant="secondary" onClick={() => check.mutate()}>{t('updater.check')}</Button>
        <Button variant="secondary" disabled={state !== 'available'} onClick={() => download.mutate()}>
          {t('updater.download')}
        </Button>
        <Button variant="primary" disabled={state !== 'downloaded'} onClick={() => install.mutate()}>
          {t('updater.installAfterClose')}
        </Button>
      </div>

      {actionError && (
        // Amber and polite: a failed check is a "not now", not a fault of the owner's.
        <p role="status" style={{ color: 'var(--warn)', fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)' }}>
          {appErrorMessage(actionError)}
        </p>
      )}
    </SettingsCard>
  )
}

registerSettingsPanel({
  key: 'updater',
  section: 'program',
  titleKey: 'updater.title',
  Component: UpdatePanel,
})
