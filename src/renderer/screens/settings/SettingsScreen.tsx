import * as React from 'react'
import { useAppStore } from '../../stores/root'
import { panelsForSection } from '../../app/settings'
import { SettingsRail } from './SettingsRail'
import { SafetyStrip } from './SafetyStrip'

export function SettingsScreen(): React.JSX.Element {
  const active = useAppStore((s) => s.activeSettingsSection)
  const setActive = useAppStore((s) => s.setActiveSettingsSection)
  const panels = panelsForSection(active)

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-6)',
        // No padding, no minHeight, no background: the shell's <main> already pads 32px and paints the
        // page. Adding a second 24px inset spent 48px of a 640px budget and pushed a section that
        // otherwise fits into a scrolling page at the 1366×768 floor.
      }}
    >
      {/* No screen title: the top bar already asks «بياناتي في أمان؟» and the rail marks «الإعدادات»
          as current, so a third label would only push the rail below the fold at 768px. The strip is
          the header — it answers the question before the owner clicks anything. */}
      <SafetyStrip onOpenSection={setActive} />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 300px',
          gap: 'var(--space-6)',
          alignItems: 'start',
        }}
      >
        <section
          // Keyed on the section so a swap is a fresh mount: panel-local state (a half-typed PIN, an
          // open restore preview) never bleeds from one errand into the next.
          key={active}
          style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)', minWidth: 0 }}
        >
          {panels.map(({ key, Component }) => (
            <Component key={key} />
          ))}
        </section>

        <SettingsRail active={active} onSelect={setActive} />
      </div>
    </div>
  )
}
