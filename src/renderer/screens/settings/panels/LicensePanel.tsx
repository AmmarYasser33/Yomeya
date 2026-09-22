import { useState } from 'react'
import { t } from '../../../i18n'
import { Badge, Button, Input, Toast } from '../../../components'
import { trpc } from '../../../lib/trpc'
import { appErrorMessage } from '../../../lib/appError'
import { registerSettingsPanel } from '../../../app/settings/registry'
import { SettingsCard } from '../../../app/settings/SettingsCard'
import { whatsappActivationText } from '../../activation/whatsappText'

export function LicensePanel() {
  const utils = trpc.useUtils()
  const status = trpc.license.status.useQuery()
  const deviceCode = trpc.license.deviceCode.useQuery()
  const importLicense = trpc.license.importLicenseFile.useMutation()
  const openWhatsapp = trpc.system.openWhatsapp.useMutation()
  const activate = trpc.license.activate.useMutation({
    onSuccess: () => { void utils.license.status.invalidate(); void utils.license.trialState.invalidate() },
  })
  const [importing, setImporting] = useState(false)
  const [licenseFile, setLicenseFile] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const activated = status.data?.activated === true

  async function copyDeviceId() {
    const fp = status.data?.fingerprint
    if (!fp) return
    try {
      await navigator.clipboard.writeText(fp)
      setCopied(true)
    } catch { /* clipboard denied — the code is on screen to read out loud anyway */ }
  }

  async function submit() {
    setError(null)
    try { await activate.mutateAsync({ licenseFile }); setImporting(false) }
    catch (e) { setError(appErrorMessage(e)) }
  }

  async function pickFile() {
    setError(null)
    try {
      const out = await importLicense.mutateAsync()
      if (out.licenseFile) setLicenseFile(out.licenseFile)
    } catch (e) { setError(appErrorMessage(e)) }
  }

  return (
    <SettingsCard
      title={t('license.title')}
      aside={activated
        ? <Badge tone="success" solid>{t('license.activated')}</Badge>
        : <Badge tone="warn">{t('license.trialTitle')}</Badge>}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)', color: 'var(--text-body)' }}>
          {t('license.deviceCode')}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          <div
            className="yomeya-num"
            dir="ltr"
            style={{
              background: 'var(--surface-sunken)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-md)',
              padding: 'var(--space-3) var(--space-4)',
              fontSize: 'var(--text-lg)',
              letterSpacing: '0.04em',
            }}
          >
            {deviceCode.data?.code}
          </div>
          {!activated && (
            <Button
              variant="secondary"
              onClick={() => openWhatsapp.mutate({
                text: whatsappActivationText(deviceCode.data?.code ?? '', status.data?.fingerprint ?? ''),
              })}
            >
              {t('license.sendWhatsapp')}
            </Button>
          )}
          <Button variant="secondary" onClick={copyDeviceId}>{t('license.copyDeviceId')}</Button>
        </div>
      </div>

      {!importing && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <Button variant="secondary" onClick={() => setImporting(true)}>
            {t(activated ? 'license.reimport' : 'license.activateCta')}
          </Button>
        </div>
      )}

      {importing && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-4)',
            paddingTop: 'var(--space-5)',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <p style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
            {t(activated ? 'license.reissueHint' : 'license.trialImportHint')}
          </p>
          <Input
            label={t('license.pasteLicense')}
            value={licenseFile}
            onChange={(e) => setLicenseFile(e.target.value)}
          />
          <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
            <Button variant="primary" disabled={licenseFile.trim() === '' || activate.isPending} onClick={submit}>
              {t('license.activate')}
            </Button>
            <Button variant="secondary" onClick={pickFile} disabled={importLicense.isPending}>
              {t('license.importFile')}
            </Button>
            <Button variant="ghost" onClick={() => { setImporting(false); setError(null) }}>
              {t('common.cancel')}
            </Button>
          </div>
          {error && (
            // Amber and polite: a mistyped or wrong-device code is recoverable, so it nudges.
            <p role="status" style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--warn)' }}>
              {error}
            </p>
          )}
        </div>
      )}

      {copied && <Toast tone="success" title={t('license.deviceIdCopied')} onClose={() => setCopied(false)} />}
    </SettingsCard>
  )
}

registerSettingsPanel({
  key: 'license',
  section: 'program',
  titleKey: 'license.title',
  Component: LicensePanel,
})
