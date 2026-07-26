import { useState } from 'react'
import { t } from '../../../i18n'
import { Badge, Button, Input } from '../../../components'
import { trpc } from '../../../lib/trpc'
import { appErrorMessage } from '../../../lib/appError'
import { registerSettingsPanel } from '../../../app/settings/registry'
import { SettingsCard } from '../../../app/settings/SettingsCard'

export function LicensePanel() {
  const utils = trpc.useUtils()
  const status = trpc.license.status.useQuery()
  const deviceCode = trpc.license.deviceCode.useQuery()
  const activate = trpc.license.activate.useMutation({
    onSuccess: () => { void utils.license.status.invalidate(); void utils.license.trialState.invalidate() },
  })
  const [importing, setImporting] = useState(false)
  const [licenseFile, setLicenseFile] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  async function copyDeviceId() {
    const fp = status.data?.fingerprint
    if (!fp) return
    await navigator.clipboard.writeText(fp)
    setCopied(true)
  }

  // Transfer = import the reissued, re-bound license file (the external Keygen step rebinds it to
  // this device's fingerprint). Concrete action wired to activate — not a no-op.
  async function submit() {
    setError(null)
    try { await activate.mutateAsync({ licenseFile }); setImporting(false) }
    catch (e) { setError(appErrorMessage(e)) }
  }

  return (
    <SettingsCard title={t('license.title')}>
      {status.data?.activated
        ? <Badge tone="success" solid>{t('license.activated')}</Badge>
        : <Badge tone="warn">{t('license.trialTitle')}</Badge>}
      <div className="yomeya-num" dir="ltr">{deviceCode.data?.code}</div>
      <Button variant="secondary" onClick={copyDeviceId}>{t('license.copyDeviceId')}</Button>
      {copied && <span>{t('license.deviceIdCopied')}</span>}
      <Button variant="secondary" onClick={() => setImporting(true)}>{t('license.transfer')}</Button>
      {importing && (
        <div>
          <p>{t('license.reissueHint')}</p>
          <Input
            label={t('license.pasteLicense')}
            placeholder={t('license.pasteLicense')}
            value={licenseFile}
            onChange={(e) => setLicenseFile(e.target.value)}
          />
          <Button variant="primary" onClick={submit}>{t('license.activate')}</Button>
          {error && <p role="alert">{error}</p>}
        </div>
      )}
    </SettingsCard>
  )
}

registerSettingsPanel({ key: 'license', titleKey: 'license.title', Component: LicensePanel })
