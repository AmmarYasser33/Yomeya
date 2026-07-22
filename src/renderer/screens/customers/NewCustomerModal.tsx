import { useState, useId } from 'react'
import { useEscapeToClose } from '../../lib/useModalDismiss'
import { Button, Input } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'

export function NewCustomerModal({ open, onClose, onCreated }: {
  open: boolean
  onClose: () => void
  /** Fired with the new customer once saved — lets the page select it and confirm the save. */
  onCreated?: (id: number, name: string) => void
}) {
  const utils = trpc.useUtils()
  const create = trpc.parties.createCustomer.useMutation({
    onSuccess: (data) => {
      utils.parties.listCustomers.invalidate()
      utils.parties.listCustomerOptions.invalidate() // so the new customer shows in pickers immediately
      onCreated?.(data.id, name.trim())
      onClose()
    },
  })
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const titleId = useId()
  useEscapeToClose(open, onClose)
  if (!open) return null
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--overlay-scrim)',
      }}
    >
      <div
        style={{
          background: 'var(--surface-card)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-lg)',
          padding: '28px 32px',
          width: 400,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
        dir="rtl"
      >
        <h3
          id={titleId}
          style={{
            fontFamily: 'var(--font-ui)',
            fontSize: 'var(--text-xl)',
            fontWeight: 'var(--weight-bold)',
            color: 'var(--text-strong)',
            margin: 0,
          }}
        >
          {t('parties.newCustomer')}
        </h3>
        <Input
          label={t('parties.name')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
        <Input
          label={t('parties.phoneOptional')}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          dir="ltr"
        />
        <p
          style={{
            fontFamily: 'var(--font-ui)',
            fontSize: 'var(--text-sm)',
            color: 'var(--text-muted)',
            margin: 0,
          }}
        >
          {t('parties.newCustomerHint')}
        </p>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <Button variant="secondary" onClick={onClose}>
            {t('parties.cancel')}
          </Button>
          <Button
            variant="success"
            disabled={name.trim().length === 0 || create.isPending}
            onClick={() => create.mutate({ name: name.trim(), phone: phone.trim() || undefined })}
          >
            {t('parties.saveCustomer')}
          </Button>
        </div>
      </div>
    </div>
  )
}
