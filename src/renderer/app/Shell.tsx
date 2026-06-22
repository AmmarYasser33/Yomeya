import * as React from 'react'
import { t } from '../i18n'
import { EmptyState } from '../components'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { LockScreen } from './LockScreen'
import { useAppStore } from '../stores/root'
import { settingsPanels } from './settings/registry'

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
  return <EmptyState title={t('app.soon')} />
}

export function Shell(): React.JSX.Element {
  const lockState = useAppStore((s) => s.lockState)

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
