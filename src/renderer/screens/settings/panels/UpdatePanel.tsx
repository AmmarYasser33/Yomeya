import { t } from '../../../i18n'
import { Button } from '../../../components'
import { trpc } from '../../../lib/trpc'
import { useUpdaterStore } from '../../../stores/updater'
import { registerSettingsPanel } from '../../../app/settings/registry'

// `updater` is not yet registered on the appRouter barrel (deferred wiring task), so it is not
// part of the AppRouter type the trpc client is built from — cast at the two call sites only.
const trpcAny = trpc as any

export function UpdatePanel() {
  const status = trpcAny.updater.status.useQuery()
  const check = trpcAny.updater.check.useMutation()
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
