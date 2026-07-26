import * as React from 'react'
import { t } from '../../i18n'
import { Button, Input, Toast } from '../../components'
import { trpc } from '../../lib/trpc'
import { lockBooks, revokeMainSession } from '../../lib/session'
import { useAppStore } from '../../stores/root'
import { registerSettingsPanel } from './registry'
import { SettingsCard } from './SettingsCard'

export function PinPanel(): React.JSX.Element {
  const setBooksLocked = useAppStore((s) => s.setBooksLocked)
  const utils = trpc.useUtils()
  const hasPin = trpc.settings.hasPin.useQuery()
  const [pinValue, setPinValue] = React.useState('')
  const [saved, setSaved] = React.useState(false)
  // Setting or changing a PIN re-locks the books: revoke any live session on Main (a PIN change
  // while unlocked would otherwise leave the old token valid) and flag the books locked.
  const setPin = trpc.settings.setPin.useMutation({
    onSuccess: () => {
      setPinValue('')
      setSaved(true)
      setBooksLocked(true)
      void utils.settings.hasPin.invalidate()
      void revokeMainSession()
    },
  })

  const canSave = /^\d{4}$/.test(pinValue) && !setPin.isPending

  const onSave = (): void => {
    if (!canSave) return
    setPin.mutate({ pin: pinValue })
  }

  return (
    <SettingsCard title={t('settings.pin.title')}>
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
      </div>

      {/* Locking on demand, but only once a PIN exists: `settings.unlock` rejects while nothing is
          stored, so offering this on a PIN-less shop would strand the owner on a screen no PIN opens. */}
      {hasPin.data?.hasPin && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-4)',
            flexWrap: 'wrap',
            paddingTop: 'var(--space-5)',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--text-subtle)', maxWidth: '42ch' }}>
            {t('settings.lockBooks.hint')}
          </span>
          <Button variant="secondary" onClick={() => { void lockBooks() }}>
            {t('settings.lockBooks.title')}
          </Button>
        </div>
      )}

      {saved && <Toast tone="success" title={t('settings.pin.saved')} onClose={() => setSaved(false)} />}
    </SettingsCard>
  )
}

registerSettingsPanel({
  key: 'pin',
  section: 'security',
  titleKey: 'settings.pin.title',
  Component: PinPanel,
})
