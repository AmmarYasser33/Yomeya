import * as React from 'react'
import { Delete } from 'lucide-react'
import { t } from '../i18n'
import { useAppStore } from '../stores/root'
import { makeTrpcClient } from '../lib/trpc'
import { startSalesOnly } from '../lib/session'

const PIN_LENGTH = 4
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9']

// Verify the PIN against Main, which on success mints the session token createContext reads.
// Returns false on a wrong PIN or an active lockout window — both surface as a thrown LOCKED error.
export async function unlockWithPin(
  client: { settings: { unlock: { mutate: (input: { pin: string }) => Promise<unknown> } } },
  pin: string,
): Promise<boolean> {
  try {
    await client.settings.unlock.mutate({ pin })
    return true
  } catch {
    return false
  }
}

// Whether Main holds a PIN at all; null when the question could not be asked.
export async function pinConfigured(
  client: { settings: { hasPin: { query: () => Promise<{ hasPin: boolean }> } } },
): Promise<boolean | null> {
  try {
    return (await client.settings.hasPin.query()).hasPin
  } catch {
    return null
  }
}

export function LockScreen(): React.JSX.Element {
  const unlock = useAppStore((s) => s.unlock)
  const [pin, setPin] = React.useState('')
  const [wrong, setWrong] = React.useState(false)

  const clientRef = React.useRef<ReturnType<typeof makeTrpcClient> | null>(null)
  if (clientRef.current === null) {
    try { clientRef.current = makeTrpcClient() } catch { /* no bridge in test */ }
  }
  const submitting = React.useRef(false)

  const append = (digit: string) => {
    setWrong(false)
    setPin((p) => (p.length >= PIN_LENGTH ? p : p + digit))
  }
  const backspace = () => {
    setWrong(false)
    setPin((p) => p.slice(0, -1))
  }

  const attempt = React.useCallback(async (candidate: string) => {
    const client = clientRef.current
    if (!client || submitting.current) return
    submitting.current = true
    const ok = await unlockWithPin(client, candidate)
    submitting.current = false
    if (ok) { setPin(''); unlock() }
    else { setWrong(true); setPin('') }
  }, [unlock])

  React.useEffect(() => {
    if (pin.length === PIN_LENGTH) attempt(pin)
  }, [pin, attempt])

  // No PIN stored means no PIN can open this screen, so it steps aside rather than trap the owner.
  React.useEffect(() => {
    const client = clientRef.current
    if (!client) return
    let live = true
    void pinConfigured(client).then((configured) => { if (live && configured === false) unlock() })
    return () => { live = false }
  }, [unlock])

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
        onClick={() => void startSalesOnly()}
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
