import { useState } from 'react'
import { t } from '../../i18n'
import { Button, Input, Badge } from '../../components'
import { trpc } from '../../lib/trpc'
import { useLicenseStore } from '../../stores/license'
import { GateShell } from '../../app/GateShell'
import { appErrorMessage } from '../../lib/appError'

function trialTone(daysLeft: number): 'brand' | 'warn' | 'danger' {
  if (daysLeft <= 1) return 'danger'
  if (daysLeft <= 5) return 'warn'
  return 'brand'
}

const titleStyle = {
  margin: 0,
  fontSize: 'var(--text-xl)',
  fontWeight: 'var(--weight-bold)',
  color: 'var(--text-strong)',
} as const

// The activate-only tRPC hooks (device QR, file import, activation) live here so they run only when
// this card is mounted — the trial and clock-rollback states never reach for them.
function ActivateCard() {
  const utils = trpc.useUtils()
  const status = trpc.license.status.useQuery()
  const deviceCode = trpc.license.deviceCode.useQuery()
  const deviceQr = trpc.license.deviceQr.useQuery()
  const openWhatsapp = trpc.system.openWhatsapp.useMutation()
  const importLicense = trpc.license.importLicenseFile.useMutation()
  const activate = trpc.license.activate.useMutation({
    onSuccess: () => {
      void utils.license.status.invalidate()
      void utils.license.trialState.invalidate()
      useLicenseStore.getState().showTrial()
    },
  })
  const [licenseFile, setLicenseFile] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  async function copyDeviceId() {
    const fp = status.data?.fingerprint
    if (!fp) return
    await navigator.clipboard.writeText(fp)
    setCopied(true)
  }

  async function submit(fileText?: string) {
    const lf = fileText ?? licenseFile
    if (!lf) return
    setError(null)
    try {
      await activate.mutateAsync({ licenseFile: lf })
    } catch (e) {
      setError(appErrorMessage(e))
    }
  }

  async function importFile() {
    setError(null)
    try {
      const r = await importLicense.mutateAsync()
      if (r.licenseFile) {
        setLicenseFile(r.licenseFile)
        await submit(r.licenseFile)
      }
    } catch (e) {
      setError(appErrorMessage(e))
    }
  }

  return (
    <>
      <h2 style={titleStyle}>{t('license.deviceCode')}</h2>

      <div style={{ display: 'flex', gap: 'var(--space-6)', alignItems: 'center' }}>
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
        {deviceQr.data?.svg && (
          <img
            alt={t('license.deviceCode')}
            width={112}
            height={112}
            src={`data:image/svg+xml;utf8,${encodeURIComponent(deviceQr.data.svg)}`}
            style={{
              background: 'var(--white)',
              borderRadius: 'var(--radius-sm)',
              padding: 'var(--space-2)',
            }}
          />
        )}
      </div>

      <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center', flexWrap: 'wrap' }}>
        <Button
          variant="secondary"
          onClick={() =>
            openWhatsapp.mutate({
              text: t('license.whatsappPrefill')
                .replace('{code}', deviceCode.data?.code ?? '')
                .replace('{fp}', status.data?.fingerprint ?? ''),
            })
          }
        >
          {t('license.sendWhatsapp')}
        </Button>
        <Button variant="secondary" onClick={copyDeviceId}>
          {t('license.copyDeviceId')}
        </Button>
        {copied && (
          <span style={{ color: 'var(--money-in)', fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-medium)' }}>
            {t('license.deviceIdCopied')}
          </span>
        )}
      </div>

      <div style={{ borderTop: '1px solid var(--border-subtle)' }} />

      <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
        <div style={{ flex: '1 1 0%' }}>
          <Input
            placeholder={t('license.pasteLicense')}
            value={licenseFile}
            onChange={(e) => setLicenseFile(e.target.value)}
          />
        </div>
        <Button variant="secondary" onClick={importFile}>
          {t('license.importFile')}
        </Button>
      </div>

      <Button variant="primary" size="lg" fullWidth onClick={() => submit()}>
        {t('license.activate')}
      </Button>

      {error != null && (
        <div
          role="status"
          style={{
            background: 'var(--warn-wash)',
            border: '1px solid var(--warn-border)',
            borderRadius: 'var(--radius-md)',
            padding: 'var(--space-3)',
            color: 'var(--warn)',
            fontSize: 'var(--text-sm)',
          }}
        >
          {error}
        </div>
      )}
    </>
  )
}

export function ActivationScreen() {
  const status = trpc.license.status.useQuery()
  const trial = trpc.license.trialState.useQuery()
  const { view, showActivate } = useLicenseStore()

  if (trial.data?.clockRolledBack) {
    return (
      <GateShell role="alertdialog" maxWidth={440}>
        <p
          style={{
            margin: 0,
            fontSize: 'var(--text-lg)',
            fontWeight: 'var(--weight-medium)',
            color: 'var(--text-strong)',
            textAlign: 'center',
          }}
        >
          {t('license.clockRolledBack')}
        </p>
        <Button
          variant="secondary"
          fullWidth
          onClick={() => {
            void trial.refetch()
            void status.refetch()
          }}
        >
          {t('license.recheck')}
        </Button>
      </GateShell>
    )
  }

  if (view === 'activate' || status.data?.mode === 'readonly') {
    return (
      <GateShell maxWidth={520}>
        <ActivateCard />
      </GateShell>
    )
  }

  const daysLeft = trial.data?.daysLeft ?? 0
  return (
    <GateShell maxWidth={440}>
      <h2 style={titleStyle}>{t('license.trialTitle')}</h2>
      <Badge tone={trialTone(daysLeft)}>{t('license.daysLeft').replace('{n}', String(daysLeft))}</Badge>
      <Button variant="primary" size="lg" fullWidth onClick={showActivate}>
        {t('license.activateCta')}
      </Button>
    </GateShell>
  )
}
