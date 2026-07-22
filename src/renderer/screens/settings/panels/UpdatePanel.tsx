import { t, type TKey } from '../../../i18n'
import { Button } from '../../../components'
import { trpc } from '../../../lib/trpc'
import { appErrorMessage } from '../../../lib/appError'
import { registerSettingsPanel } from '../../../app/settings/registry'
import { SettingsCard } from '../../../app/settings/SettingsCard'

type UState = 'idle' | 'checking' | 'available' | 'downloading' | 'downloaded' | 'error'

const STATE_LABEL: Record<UState, TKey> = {
  idle: 'updater.state_idle',
  checking: 'updater.state_checking',
  available: 'updater.state_available',
  downloading: 'updater.state_downloading',
  downloaded: 'updater.state_downloaded',
  error: 'updater.state_error',
}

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

  const state: UState = status.data?.state ?? 'idle'
  const actionError = check.error ?? download.error ?? install.error

  return (
    <SettingsCard title={t('updater.title')}>
      <p>{t(STATE_LABEL[state])}</p>
      {state === 'available' && status.data?.version && <p>{status.data.version}</p>}
      {state === 'downloading' && <p>{status.data?.progress ?? 0}%</p>}
      {state === 'downloaded' && <p>{t('updater.snapshotFirst')}</p>}
      <Button variant="secondary" onClick={() => check.mutate()}>{t('updater.check')}</Button>
      <Button variant="secondary" disabled={state !== 'available'} onClick={() => download.mutate()}>
        {t('updater.download')}
      </Button>
      <Button variant="primary" disabled={state !== 'downloaded'} onClick={() => install.mutate()}>
        {t('updater.installAfterClose')}
      </Button>
      {actionError && (
        <p role="status" style={{ color: 'var(--warn)', fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)' }}>
          {appErrorMessage(actionError)}
        </p>
      )}
    </SettingsCard>
  )
}

registerSettingsPanel({ key: 'updater', titleKey: 'updater.title', Component: UpdatePanel })
