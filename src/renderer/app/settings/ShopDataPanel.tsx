import * as React from 'react'
import { t } from '../../i18n'
import { Button, Input } from '../../components'
import { trpc } from '../../lib/trpc'
import { registerSettingsPanel } from './registry'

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
    setShop.mutate({
      name: form.name.trim(),
      phone: trimmedOrUndefined(form.phone),
      address: trimmedOrUndefined(form.address),
      taxId: trimmedOrUndefined(form.taxId),
      commercialReg: trimmedOrUndefined(form.commercialReg),
    })
  }

  return (
    <section
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-5)',
        maxWidth: 520,
        padding: 'var(--space-6)',
        background: 'var(--surface-card)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-lg)',
      }}
    >
      <h2 style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-lg)', fontWeight: 'var(--weight-bold)', color: 'var(--text-strong)' }}>
        {t('settings.shop.title')}
      </h2>
      <Input label={t('settings.shop.name')} value={form.name} onChange={update('name')} />
      <Input label={t('settings.shop.phone')} value={form.phone} onChange={update('phone')} numeric />
      <Input label={t('settings.shop.address')} value={form.address} onChange={update('address')} />
      <Input label={t('settings.shop.taxId')} value={form.taxId} onChange={update('taxId')} numeric />
      <Input label={t('settings.shop.commercialReg')} value={form.commercialReg} onChange={update('commercialReg')} numeric />
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
        <Button onClick={onSave} disabled={setShop.isPending || form.name.trim() === ''}>
          {t('common.save')}
        </Button>
        {setShop.isSuccess && (
          <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--money-in)' }}>
            {t('settings.shop.saved')}
          </span>
        )}
      </div>
    </section>
  )
}

registerSettingsPanel({ key: 'shop', titleKey: 'settings.shop.title', Component: ShopDataPanel })
