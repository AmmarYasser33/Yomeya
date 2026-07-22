import { useEffect, useRef, useState } from 'react'
import { t } from '../../../i18n'
import { Button, Toast } from '../../../components'
import { trpc } from '../../../lib/trpc'
import { usePrintingStore } from '../../../stores/printing'
import { registerSettingsPanel } from '../../../app/settings/registry'
import { SettingsCard } from '../../../app/settings/SettingsCard'

export function PrinterPanel() {
  const { settings, setWidth, setDrawerKick, setPrinter, setAll } = usePrintingStore()
  const printers = trpc.printing.getPrinters.useQuery()
  const testPage = trpc.printing.testPage.useMutation()
  const printerCfg = trpc.settings.getPrinter.useQuery()
  const savePrinterCfg = trpc.settings.setPrinter.useMutation()
  const [toast, setToast] = useState<{ tone: 'success' | 'danger'; msg: string } | null>(null)
  const [saved, setSaved] = useState(false)
  const hydrated = useRef(false)

  // Hydrate the store from the persisted config exactly once, on the first load — guarded by a ref
  // (not just the query data reference) since a query hook can hand back a fresh object each render.
  useEffect(() => {
    if (hydrated.current || !printerCfg.data) return
    hydrated.current = true
    setAll({
      widthMm: printerCfg.data.widthMm,
      drawerKick: printerCfg.data.drawerKick,
      printerName: printerCfg.data.printerName,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [printerCfg.data])

  function persist(next: typeof settings) {
    savePrinterCfg.mutate(next, {
      onSuccess: () => {
        setSaved(true)
        window.setTimeout(() => setSaved(false), 3200)
      },
    })
  }

  function onWidthChange(w: 80 | 58) {
    setWidth(w)
    persist({ ...settings, widthMm: w })
  }

  function onDrawerKickChange(v: boolean) {
    setDrawerKick(v)
    persist({ ...settings, drawerKick: v })
  }

  function onPrinterChange(name: string) {
    setPrinter(name)
    persist({ ...settings, printerName: name })
  }

  async function runTest() {
    const out = await testPage.mutateAsync()
    setToast(out.result.ok
      ? { tone: 'success', msg: t('printing.testOk') }
      : { tone: 'danger', msg: t('printing.failed') })
  }

  return (
    <SettingsCard title={t('printing.title')}>
      <fieldset>
        <label>
          <input type="radio" name="width" checked={settings.widthMm === 80} onChange={() => onWidthChange(80)} />
          {t('printing.width80')}
        </label>
        <label>
          <input type="radio" name="width" checked={settings.widthMm === 58} onChange={() => onWidthChange(58)} />
          {t('printing.width58')}
        </label>
      </fieldset>
      <label>
        <input type="checkbox" checked={settings.drawerKick} onChange={(e) => onDrawerKickChange(e.target.checked)} />
        {t('printing.drawerKick')}
      </label>
      <label>
        {t('printing.choosePrinter')}
        <select value={settings.printerName ?? ''} onChange={(e) => onPrinterChange(e.target.value)}>
          {(printers.data?.printers ?? []).map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </label>
      <Button variant="secondary" onClick={runTest}>{t('printing.testPage')}</Button>
      {saved && <Toast tone="success" title={t('printing.saved')} onClose={() => setSaved(false)} />}
      {toast && <Toast tone={toast.tone} title={toast.msg} onClose={() => setToast(null)} />}
    </SettingsCard>
  )
}

registerSettingsPanel({ key: 'printer', titleKey: 'printing.title', Component: PrinterPanel })
