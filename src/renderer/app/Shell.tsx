import * as React from 'react'
import { Lock } from 'lucide-react'
import { t } from '../i18n'
import { EmptyState } from '../components'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { LockScreen } from './LockScreen'
import { useAppStore } from '../stores/root'
import { settingsPanels } from './settings'
import { DrawerScreen } from '../screens/drawer/DrawerScreen'
import { CloseScreen } from '../screens/close/CloseScreen'
import ReportsScreen from '../screens/reports/ReportsScreen'
import { KEYMAP } from '../../main/lib/keymap'
import { makeTrpcClient } from '../lib/trpc'

// Pure helper — unit-tested in readonly.test.tsx
export function canSell(readOnly: boolean): boolean {
  return !readOnly
}

function SaleReadOnlyBanner({ message }: { message: string }): React.JSX.Element {
  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--space-4)',
        background: 'var(--surface-card)',
        border: '1px solid var(--money-out-border)',
        borderRadius: 'var(--radius-lg)',
        padding: 'var(--space-8)',
        color: 'var(--money-out)',
        textAlign: 'center',
      }}
    >
      <Lock size={40} aria-hidden="true" />
      <p
        style={{
          margin: 0,
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-lg)',
          fontWeight: 'var(--weight-semibold)',
          maxWidth: '40ch',
          lineHeight: 'var(--leading-normal)',
        }}
      >
        {message}
      </p>
    </div>
  )
}

function SettingsRoute(): React.JSX.Element {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      {settingsPanels.map(({ key, Component }) => (
        <Component key={key} />
      ))}
    </div>
  )
}

function RouteContent(): React.JSX.Element {
  const route = useAppStore((s) => s.route)
  const readOnly = useAppStore((s) => s.readOnly)

  if (route === 'sale' && !canSell(readOnly)) {
    return <SaleReadOnlyBanner message={t('license.readOnly')} />
  }

  if (route === 'settings') return <SettingsRoute />
  if (route === 'drawer') return <DrawerScreen />
  if (route === 'close') return <CloseScreen />
  if (route === 'reports') return <ReportsScreen />
  return <EmptyState title={t('app.soon')} />
}

function useGlobalKeys() {
  const setRoute = useAppStore((s) => s.setRoute)
  const lockState = useAppStore((s) => s.lockState)
  React.useEffect(() => {
    if (lockState !== 'unlocked') return
    function onKey(e: KeyboardEvent) {
      if (e.key === KEYMAP.closeDay.key) {
        e.preventDefault()
        setRoute('close')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lockState, setRoute])
}

export function Shell(): React.JSX.Element {
  const lockState = useAppStore((s) => s.lockState)
  const setReadOnly = useAppStore((s) => s.setReadOnly)

  // Fetch trial state on mount; guarded so the app works before/without the bridge
  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const client = makeTrpcClient()
        const state = await client.license.trialState.query()
        if (!cancelled) setReadOnly(state.readOnly)
      } catch { /* IPC bridge unavailable in test/jsdom */ }
    })()
    return () => { cancelled = true }
  }, [setReadOnly])

  useGlobalKeys()

  if (lockState === 'locked') {
    return (
      <div dir="rtl">
        <LockScreen />
      </div>
    )
  }

  return (
    <div dir="rtl" style={{ display: 'flex', height: '100vh', background: 'var(--bg-app)', color: 'var(--text-body)' }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar />
        <main style={{ flex: 1, overflow: 'auto', padding: 'var(--space-7)' }}>
          <RouteContent />
        </main>
      </div>
    </div>
  )
}
