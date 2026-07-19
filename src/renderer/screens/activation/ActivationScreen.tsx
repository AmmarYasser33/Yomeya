import { useState } from 'react'
import { t } from '../../i18n'
import { Button, Input, Badge } from '../../components'
import { trpc } from '../../lib/trpc'
import { useLicenseStore } from '../../stores/license'

function trialTone(daysLeft: number): 'brand' | 'warn' | 'danger' {
  if (daysLeft <= 1) return 'danger'
  if (daysLeft <= 5) return 'warn'
  return 'brand'
}

export function ActivationScreen() {
  const utils = trpc.useUtils()
  const status = trpc.license.status.useQuery()
  const trial = trpc.license.trialState.useQuery()
  const deviceCode = trpc.license.deviceCode.useQuery()
  const openWhatsapp = trpc.system.openWhatsapp.useMutation()
  const activate = trpc.license.activate.useMutation({
    onSuccess: () => {
      void utils.license.status.invalidate()
      void utils.license.trialState.invalidate()
      useLicenseStore.getState().showTrial()
    },
  })
  const { view, showActivate } = useLicenseStore()
  const [licenseFile, setLicenseFile] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  async function copyDeviceId() {
    const fp = status.data?.fingerprint
    if (!fp) return
    await navigator.clipboard.writeText(fp)
    setCopied(true)
  }

  if (trial.data?.clockRolledBack) {
    return (
      <div role="alertdialog">
        <p>{t('license.clockRolledBack')}</p>
        <Button variant="secondary" onClick={() => { void trial.refetch(); void status.refetch() }}>{t('license.recheck')}</Button>
      </div>
    )
  }

  if (view === 'activate' || status.data?.mode === 'readonly') {
    async function submit() {
      setError(null)
      try { await activate.mutateAsync({ licenseFile }) }
      catch (e: any) { setError(t((e?.data?.app?.messageKey ?? 'license.invalid') as any)) }
    }
    return (
      <div>
        <h2>{t('license.deviceCode')}</h2>
        <div className="yomeya-num" dir="ltr">{deviceCode.data?.code}</div>
        <Button variant="secondary" onClick={() => openWhatsapp.mutate({
          text: t('license.whatsappPrefill')
            .replace('{code}', deviceCode.data?.code ?? '')
            .replace('{fp}', status.data?.fingerprint ?? ''),
        })}>{t('license.sendWhatsapp')}</Button>
        <Button variant="secondary" onClick={copyDeviceId}>{t('license.copyDeviceId')}</Button>
        {copied && <span>{t('license.deviceIdCopied')}</span>}
        <Input placeholder={t('license.pasteLicense')} value={licenseFile} onChange={(e) => setLicenseFile(e.target.value)} />
        <Button variant="primary" onClick={submit}>{t('license.activate')}</Button>
        {error && <p role="alert">{error}</p>}
      </div>
    )
  }

  const daysLeft = trial.data?.daysLeft ?? 0
  return (
    <div>
      <h2>{t('license.trialTitle')}</h2>
      <Badge tone={trialTone(daysLeft)}>{t('license.daysLeft').replace('{n}', String(daysLeft))}</Badge>
      <Button variant="primary" onClick={showActivate}>{t('license.activateCta')}</Button>
    </div>
  )
}
