import { useRef, useState } from 'react'
import { t, parseMoney } from '../../i18n' // renderer re-export — renderer code never imports from src/main
import { Button, Input, Badge } from '../../components'
import { GateShell } from '../../app/GateShell'
import { trpc, type RouterInputs } from '../../lib/trpc' // RouterInputs = inferRouterInputs<AppRouter>

type Props = { onDone: () => void }

// The four wizard steps, in flow order — labels double as the progress indicator.
const STEP_KEYS = [
  'onboarding.stepShop',
  'onboarding.stepDrawer',
  'onboarding.stepItems',
  'onboarding.stepPrinter',
] as const

export function FirstRunWizard({ onDone }: Props) {
  const [step, setStep] = useState(0)
  const [shopName, setShopName] = useState('')
  const [drawer, setDrawer] = useState('')
  const [items, setItems] = useState<{ name: string; price: string }[]>([])
  const [itemName, setItemName] = useState('')
  const [itemPrice, setItemPrice] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [nameError, setNameError] = useState(false)
  const [busy, setBusy] = useState(false)
  const submitting = useRef(false)

  const setShop = trpc.settings.setShop.useMutation()
  const deposit = trpc.cash.deposit.useMutation()
  const createItem = trpc.inventory.createItem.useMutation()
  const complete = trpc.onboarding.completeFirstRun.useMutation()

  function next() {
    if (step === 0 && shopName.trim() === '') { setNameError(true); return } // step 1 is the only required step
    setNameError(false)
    setStep((s) => Math.min(3, s + 1))
  }

  function addItem() {
    if (itemName.trim() === '') return
    setItems((xs) => [...xs, { name: itemName, price: itemPrice }])
    setItemName(''); setItemPrice('')
  }

  async function finish() {
    if (submitting.current) return // blocks a same-tick double-click from re-posting the deposit
    submitting.current = true
    setBusy(true)
    setError(null)
    try {
      await setShop.mutateAsync({ name: shopName })
      if (drawer.trim() !== '') await deposit.mutateAsync({ amount: parseMoney(drawer) })
      for (const it of items) {
        // ItemInput is Plan 1's frozen type (inferred via inferRouterInputs on trpc.inventory.createItem).
        // The wizard supplies the required fields for a simple item — no `as any` cast. createItem's input
        // has NO `type` field (the router hardcodes type='simple'); sending it would be a TS excess-property error.
        const input: RouterInputs['inventory']['createItem'] = {
          name: it.name,
          price: parseMoney(it.price),
          unit: t('inventory.defaultUnit'),
        }
        await createItem.mutateAsync(input)
      }
      await complete.mutateAsync()
      onDone()
    } catch {
      // v1: a retry after a mid-sequence failure may re-run an already-succeeded setShop/deposit/createItem —
      // acceptable for now (local writes, rare); this only needs to end the no-feedback soft-lock.
      setError(t('onboarding.finishError'))
      submitting.current = false
      setBusy(false)
    }
  }

  return (
    <GateShell role="dialog" ariaLabel={t('onboarding.wizardTitle')} maxWidth={480}>
      <h2
        style={{
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-xl)',
          fontWeight: 'var(--weight-bold)',
          color: 'var(--text-strong)',
          margin: 0,
        }}
      >
        {t('onboarding.wizardTitle')}
      </h2>

      {/* decorative step indicator — the nav buttons carry the real affordance */}
      <div
        aria-hidden="true"
        style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}
      >
        {STEP_KEYS.map((key, i) => (
          <span
            key={key}
            style={{
              fontFamily: 'var(--font-ui)',
              fontSize: 'var(--text-sm)',
              color: i === step ? 'var(--brand)' : 'var(--text-muted)',
              fontWeight: i === step ? 'var(--weight-bold)' : 'var(--weight-medium)',
            }}
          >
            {t(key)}
          </span>
        ))}
      </div>

      {step === 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <Input
            label={t('onboarding.shopName')}
            value={shopName}
            onChange={(e) => { setShopName(e.target.value); setNameError(false) }}
          />
          {nameError && (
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
              {t('onboarding.shopNameRequired')}
            </div>
          )}
        </div>
      )}
      {step === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <Input label={t('onboarding.openingDrawer')} numeric suffix={t('components.currencySuffix')} value={drawer} onChange={(e) => setDrawer(e.target.value)} />
        </div>
      )}
      {step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <Input label={t('onboarding.itemName')} value={itemName} onChange={(e) => setItemName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addItem() }} />
          <Input label={t('onboarding.itemPrice')} numeric suffix={t('components.currencySuffix')} value={itemPrice} onChange={(e) => setItemPrice(e.target.value)} />
          <Button variant="secondary" onClick={addItem}>{t('onboarding.addItem')}</Button>
          <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
            {items.map((it, i) => <Badge key={i} tone="brand">{it.name}</Badge>)}
          </div>
        </div>
      )}
      {step === 3 && (
        <p style={{ color: 'var(--text-body)', fontSize: 'var(--text-sm)', margin: 0 }}>{t('onboarding.stepPrinter')}</p>
      )}
      {error != null && (
        <p role="alert" style={{ color: 'var(--money-out)', fontSize: 'var(--text-sm)', margin: 0 }}>{error}</p>
      )}
      <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'space-between' }}>
        {step > 0 && <Button variant="secondary" onClick={() => setStep((s) => s - 1)}>{t('onboarding.back')}</Button>}
        {step < 3
          ? <Button variant="primary" onClick={next}>{t('onboarding.next')}</Button>
          : <Button variant="success" onClick={finish} disabled={busy}>{t('onboarding.finish')}</Button>}
      </div>
    </GateShell>
  )
}
