import { t } from '../../../i18n'
import { Button } from '../../../components'
import { trpc } from '../../../lib/trpc'
import { useUpdaterStore } from '../../../stores/updater'
import { registerSettingsPanel } from '../../../app/settings/registry'

export function UpdatePanel() {
  const status = trpc.updater.status.useQuery()
  const check = trpc.updater.check.useMutation()
  const { markChecked } = useUpdaterStore()

  async function runCheck() {
    await check.mutateAsync()
    markChecked()
  }

  const state = status.data?.state ?? 'idle'
  return (
    <section>
      <h2>{t('updater.title')}</h2>
      <p>{t(`updater.state_${state}` as any)}</p>
      <Button variant="secondary" onClick={runCheck}>{t('updater.check')}</Button>
    </section>
  )
}

registerSettingsPanel({ key: 'updater', titleKey: 'updater.title', Component: UpdatePanel })
