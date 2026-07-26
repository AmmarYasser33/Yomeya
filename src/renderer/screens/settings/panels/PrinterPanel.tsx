import { useEffect, useMemo, useRef, useState } from 'react'
import { t } from '../../../i18n'
import { Button, SegmentedChoice, Select, Toast, Toggle } from '../../../components'
import { trpc } from '../../../lib/trpc'
import { usePrintingStore } from '../../../stores/printing'
import { registerSettingsPanel } from '../../../app/settings/registry'
import { SettingsCard } from '../../../app/settings/SettingsCard'

type WidthValue = '80' | '58'

const WIDTH_OPTIONS: { value: WidthValue; label: string }[] = [
  { value: '80', label: t('printing.width80') },
  { value: '58', label: t('printing.width58') },
]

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

  const printerOptions = useMemo(
    () => (printers.data?.printers ?? []).map((p) => ({ value: p, label: p })),
    [printers.data],
  )
  const noPrinters = printerOptions.length === 0

  function persist(next: typeof settings) {
    savePrinterCfg.mutate(next, {
      onSuccess: () => {
        setSaved(true)
        window.setTimeout(() => setSaved(false), 3200)
      },
    })
  }

  function onWidthChange(value: WidthValue) {
    const w = value === '80' ? 80 : 58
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

  // A failing test page must land as the "printer isn't answering" nudge, not an unhandled rejection.
  async function runTest() {
    try {
      const out = await testPage.mutateAsync()
      setToast(out.result.ok
        ? { tone: 'success', msg: t('printing.testOk') }
        : { tone: 'danger', msg: t('printing.failed') })
    } catch {
      setToast({ tone: 'danger', msg: t('printing.failed') })
    }
  }

  return (
    <SettingsCard title={t('printing.title')}>
      <SegmentedChoice
        legend={t('printing.widthLegend')}
        name="receipt-width"
        value={settings.widthMm === 58 ? '58' : '80'}
        options={WIDTH_OPTIONS}
        onChange={onWidthChange}
        hint={t('printing.widthHint')}
      />

      <Toggle
        label={t('printing.drawerKick')}
        hint={t('printing.drawerKickHint')}
        checked={settings.drawerKick}
        onChange={onDrawerKickChange}
      />

      {/* With no printer attached the field is disabled, so the reason must live in the HINT: disabled
          ink on the sunken fill is deliberately faint, and that is the one line the owner has to read. */}
      <Select
        label={t('printing.choosePrinter')}
        value={settings.printerName ?? ''}
        options={printerOptions}
        onValueChange={onPrinterChange}
        // A blank closed field says nothing: while no printer is chosen the empty option names itself.
        placeholder={settings.printerName ? undefined : t('printing.noneChosen')}
        hint={noPrinters ? t('printing.noPrinters') : t('printing.printerHint')}
        disabled={noPrinters}
      />

      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
        <Button variant="secondary" onClick={runTest} disabled={noPrinters || testPage.isPending}>
          {t('printing.testPage')}
        </Button>
        <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--text-subtle)' }}>
          {t('printing.autoSaved')}
        </span>
      </div>

      {saved && <Toast tone="success" title={t('printing.saved')} onClose={() => setSaved(false)} />}
      {toast && <Toast tone={toast.tone} title={toast.msg} onClose={() => setToast(null)} />}
    </SettingsCard>
  )
}

registerSettingsPanel({
  key: 'printer',
  section: 'printer',
  titleKey: 'printing.title',
  Component: PrinterPanel,
})
