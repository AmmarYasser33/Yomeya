import * as React from 'react'
import { t } from '../../../i18n'
import { Button, Toast } from '../../../components'
import { makeTrpcClient } from '../../../lib/trpc'
import { printHtml } from '../../../lib/printHtml'
import { registerSettingsPanel } from '../../../app/settings/registry'
import { SettingsCard } from '../../../app/settings/SettingsCard'

export function ToolsPanel(): React.JSX.Element {
  const [toast, setToast] = React.useState<{ tone: 'success' | 'info'; msg: string } | null>(null)

  const clientRef = React.useRef<ReturnType<typeof makeTrpcClient> | null>(null)
  if (clientRef.current === null) {
    try { clientRef.current = makeTrpcClient() } catch { /* no bridge in test */ }
  }

  async function printStickers() {
    try {
      const client = clientRef.current
      if (!client) return
      const rows = await client.inventory.listItems.query({})
      const specs = rows
        .filter((r) => r.barcode)
        .map((r) => ({ label: r.name, code: r.barcode as string }))
      if (specs.length === 0) {
        setToast({ tone: 'info', msg: t('settings.tools.noBarcodes') })
        return
      }
      const { svg } = await client.onboarding.generateStickers.mutate({ specs })
      printHtml(`<!doctype html><meta charset="utf-8"><body style="margin:0">${svg}</body>`)
    } catch { /* swallow: no-op in the no-bridge test env */ }
  }

  async function printGuide() {
    try {
      const client = clientRef.current
      if (!client) return
      const { html } = await client.onboarding.printGuide.query()
      printHtml(html)
    } catch { /* swallow: no-op in the no-bridge test env */ }
  }

  async function sendLogs() {
    try {
      const client = clientRef.current
      if (!client) return
      const { combined, version } = await client.onboarding.collectLogs.query()
      await navigator.clipboard.writeText(combined)
      client.system.openWhatsapp.mutate({ text: t('settings.tools.logsPrefill').replace('{version}', version) }).catch(() => {})
      setToast({ tone: 'success', msg: t('settings.tools.logsCopied') })
    } catch { /* swallow: no-op in the no-bridge test env */ }
  }

  return (
    <SettingsCard title={t('settings.tools.title')}>
      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
        <Button variant="secondary" onClick={printStickers}>{t('onboarding.stickers')}</Button>
        <Button variant="secondary" onClick={printGuide}>{t('onboarding.printGuide')}</Button>
        <Button variant="secondary" onClick={sendLogs}>{t('onboarding.sendLogs')}</Button>
      </div>
      {toast && <Toast tone={toast.tone} title={toast.msg} onClose={() => setToast(null)} />}
    </SettingsCard>
  )
}

registerSettingsPanel({
  key: 'tools',
  section: 'tools',
  titleKey: 'settings.tools.title',
  Component: ToolsPanel,
})
