import * as React from 'react'
import { t } from '../i18n'
import { EmptyState } from '../components'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { LockScreen } from './LockScreen'
import { useAppStore } from '../stores/root'
import { settingsPanels } from './settings'
import { DrawerScreen } from '../screens/drawer/DrawerScreen'
import { CloseScreen } from '../screens/close/CloseScreen'
import { KEYMAP } from '../../main/lib/keymap'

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
  if (route === 'settings') return <SettingsRoute />
  if (route === 'drawer') return <DrawerScreen />
  if (route === 'close') return <CloseScreen />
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
