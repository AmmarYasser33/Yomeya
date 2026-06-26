import * as React from 'react'
import { t } from '../../i18n'
import { Button, Input } from '../../components'
import { trpc } from '../../lib/trpc'
import { revokeMainSession } from '../../lib/session'
import { useAppStore } from '../../stores/root'
import { registerSettingsPanel } from './registry'

export function PinPanel(): React.JSX.Element {
  const setBooksLocked = useAppStore((s) => s.setBooksLocked)
  // Setting or changing a PIN re-locks the books: revoke any live session on Main (a PIN change
  // while unlocked would otherwise leave the old token valid) and flag the books locked.
  const setPin = trpc.settings.setPin.useMutation({
    onSuccess: () => { setPinValue(''); setBooksLocked(true); void revokeMainSession() },
  })
  const [pinValue, setPinValue] = React.useState('')

  const canSave = /^\d{4}$/.test(pinValue) && !setPin.isPending

  const onSave = (): void => {
    if (!canSave) return
    setPin.mutate({ pin: pinValue })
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
        {t('settings.pin.title')}
      </h2>
      <Input
        label={t('settings.pin.newPin')}
        hint={t('settings.pin.hint')}
        value={pinValue}
        onChange={(e) => setPinValue(e.target.value.replace(/\D/g, '').slice(0, 4))}
        numeric
        inputMode="numeric"
        type="password"
        maxLength={4}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
        <Button onClick={onSave} disabled={!canSave}>
          {t('settings.pin.set')}
        </Button>
        {setPin.isSuccess && (
          <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--money-in)' }}>
            {t('settings.pin.saved')}
          </span>
        )}
      </div>
    </section>
  )
}

registerSettingsPanel({ key: 'pin', titleKey: 'settings.pin.title', Component: PinPanel })
