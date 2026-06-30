import { useState } from 'react'
import { t } from '../../../i18n'
import { Button, Toast } from '../../../components'
import { trpc } from '../../../lib/trpc'
import { usePrintingStore } from '../../../stores/printing'
import { registerSettingsPanel } from '../../../app/settings/registry'

export function PrinterPanel() {
  const { settings, setWidth, setDrawerKick, setPrinter } = usePrintingStore()
  const printers = trpc.printing.getPrinters.useQuery()
  const testPage = trpc.printing.testPage.useMutation()
  const [toast, setToast] = useState<{ tone: 'success' | 'danger'; msg: string } | null>(null)

  async function runTest() {
    const out = await testPage.mutateAsync()
    setToast(out.result.ok
      ? { tone: 'success', msg: t('printing.testOk') }
      : { tone: 'danger', msg: t('printing.failed') })
  }

  return (
    <section>
      <h2>{t('printing.title')}</h2>
      <fieldset>
        <label>
          <input type="radio" name="width" checked={settings.widthMm === 80} onChange={() => setWidth(80)} />
          {t('printing.width80')}
        </label>
        <label>
          <input type="radio" name="width" checked={settings.widthMm === 58} onChange={() => setWidth(58)} />
          {t('printing.width58')}
        </label>
      </fieldset>
      <label>
        <input type="checkbox" checked={settings.drawerKick} onChange={(e) => setDrawerKick(e.target.checked)} />
        {t('printing.drawerKick')}
      </label>
      <label>
        {t('printing.choosePrinter')}
        <select value={settings.printerName ?? ''} onChange={(e) => setPrinter(e.target.value)}>
          {(printers.data?.printers ?? []).map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </label>
      <Button variant="secondary" onClick={runTest}>{t('printing.testPage')}</Button>
      {toast && <Toast tone={toast.tone} title={toast.msg} onClose={() => setToast(null)} />}
    </section>
  )
}

registerSettingsPanel({ key: 'printer', titleKey: 'printing.title', Component: PrinterPanel })
