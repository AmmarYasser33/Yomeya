import * as React from 'react'
import { t } from '../../i18n'
import { Button, Input, Toast } from '../../components'
import { trpc } from '../../lib/trpc'
import { registerSettingsPanel } from './registry'
import { SettingsCard } from './SettingsCard'

type ShopForm = {
  name: string
  phone: string
  address: string
  taxId: string
  commercialReg: string
}

const EMPTY: ShopForm = { name: '', phone: '', address: '', taxId: '', commercialReg: '' }

function trimmedOrUndefined(value: string): string | undefined {
  const v = value.trim()
  return v === '' ? undefined : v
}

export function ShopDataPanel(): React.JSX.Element {
  const utils = trpc.useUtils()
  const shopQuery = trpc.settings.getShop.useQuery()
  const setShop = trpc.settings.setShop.useMutation({
    onSuccess: () => utils.settings.getShop.invalidate(),
  })

  const [form, setForm] = React.useState<ShopForm>(EMPTY)
  const [saved, setSaved] = React.useState(false)

  React.useEffect(() => {
    const shop = shopQuery.data
    if (!shop) return
    setForm({
      name: shop.name ?? '',
      phone: shop.phone ?? '',
      address: shop.address ?? '',
      taxId: shop.taxId ?? '',
      commercialReg: shop.commercialReg ?? '',
    })
  }, [shopQuery.data])

  const update = (key: keyof ShopForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const onSave = (): void => {
    setShop.mutate(
      {
        name: form.name.trim(),
        phone: trimmedOrUndefined(form.phone),
        address: trimmedOrUndefined(form.address),
        taxId: trimmedOrUndefined(form.taxId),
        commercialReg: trimmedOrUndefined(form.commercialReg),
      },
      { onSuccess: () => setSaved(true) },
    )
  }

  return (
    <SettingsCard title={t('settings.shop.title')}>
      <Input label={t('settings.shop.name')} value={form.name} onChange={update('name')} />
      <Input label={t('settings.shop.address')} value={form.address} onChange={update('address')} />

      {/* The three short reference numbers pair up rather than each taking a 700px row. */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 'var(--space-4)' }}>
        <Input label={t('settings.shop.phone')} value={form.phone} onChange={update('phone')} numeric inputMode="numeric" />
        <Input label={t('settings.shop.taxId')} value={form.taxId} onChange={update('taxId')} numeric inputMode="numeric" />
        <Input
          label={t('settings.shop.commercialReg')}
          value={form.commercialReg}
          onChange={update('commercialReg')}
          numeric
          inputMode="numeric"
        />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
        <Button onClick={onSave} disabled={setShop.isPending || form.name.trim() === ''}>
          {t('common.save')}
        </Button>
      </div>

      {saved && <Toast tone="success" title={t('settings.shop.saved')} onClose={() => setSaved(false)} />}
    </SettingsCard>
  )
}

registerSettingsPanel({
  key: 'shop',
  section: 'shop',
  titleKey: 'settings.shop.title',
  Component: ShopDataPanel,
})
