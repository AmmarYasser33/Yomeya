import * as React from 'react'
import { Delete } from 'lucide-react'
import { t } from '../i18n'
import { useAppStore } from '../stores/root'

const PIN_LENGTH = 4
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9']

export function LockScreen(): React.JSX.Element {
  const unlock = useAppStore((s) => s.unlock)
  const setRoute = useAppStore((s) => s.setRoute)
  const [pin, setPin] = React.useState('')
  const [wrong, setWrong] = React.useState(false)

  const append = (digit: string) => {
    setWrong(false)
    setPin((p) => (p.length >= PIN_LENGTH ? p : p + digit))
  }
  const backspace = () => {
    setWrong(false)
    setPin((p) => p.slice(0, -1))
  }

  const submit = React.useCallback(() => {
    // The unlock check is server-side; trpc.settings.unlock wires in next task.
    // On success it calls unlock(); a rejected PIN sets the wrong-PIN message.
    unlock()
  }, [unlock])

  React.useEffect(() => {
    if (pin.length === PIN_LENGTH) submit()
  }, [pin, submit])

  const enterSaleOnly = () => {
    unlock()
    setRoute('sale')
  }

  return (
    <div
      style={{
        height: '100vh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--space-7)',
        background: 'var(--surface-brand)',
        color: 'var(--text-on-brand)',
        fontFamily: 'var(--font-ui)',
      }}
    >
      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 'var(--weight-bold)' }}>{t('lock.title')}</div>
        <div style={{ fontSize: 'var(--text-sm)', opacity: 0.85 }}>{t('lock.hint')}</div>
      </div>

      <div style={{ display: 'flex', gap: 'var(--space-3)' }} aria-hidden="true">
        {Array.from({ length: PIN_LENGTH }).map((_, i) => (
          <span
            key={i}
            style={{
              width: '18px',
              height: '18px',
              borderRadius: 'var(--radius-full)',
              border: '2px solid rgba(255,255,255,0.6)',
              background: i < pin.length ? 'var(--white)' : 'transparent',
            }}
          />
        ))}
      </div>

      {wrong && <div style={{ color: 'var(--red-200)', fontSize: 'var(--text-sm)' }}>{t('lock.wrong')}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 80px)', gap: 'var(--space-3)' }}>
        {KEYS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => append(k)}
            style={{
              height: '72px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(255,255,255,0.08)',
              color: 'var(--white)',
              fontFamily: 'var(--font-number)',
              fontSize: 'var(--text-2xl)',
              fontWeight: 'var(--weight-semibold)',
              cursor: 'pointer',
            }}
          >
            {k}
          </button>
        ))}
        <span />
        <button
          type="button"
          onClick={() => append('0')}
          style={{
            height: '72px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(255,255,255,0.2)',
            background: 'rgba(255,255,255,0.08)',
            color: 'var(--white)',
            fontFamily: 'var(--font-number)',
            fontSize: 'var(--text-2xl)',
            fontWeight: 'var(--weight-semibold)',
            cursor: 'pointer',
          }}
        >
          0
        </button>
        <button
          type="button"
          onClick={backspace}
          aria-label={t('common.back')}
          style={{
            height: '72px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(255,255,255,0.2)',
            background: 'transparent',
            color: 'var(--white)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <Delete size={24} aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        onClick={enterSaleOnly}
        style={{
          background: 'transparent',
          border: 'none',
          color: 'var(--text-on-brand)',
          fontFamily: 'inherit',
          fontSize: 'var(--text-md)',
          fontWeight: 'var(--weight-medium)',
          textDecoration: 'underline',
          cursor: 'pointer',
        }}
      >
        {t('lock.saleOnly')}
      </button>
    </div>
  )
}
