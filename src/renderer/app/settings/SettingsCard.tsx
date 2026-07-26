import * as React from 'react'

export function SettingsCard({ title, aside, children }: {
  title: string
  aside?: React.ReactNode
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <section
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-5)',
        // Fills the section pane (≈666px at the 1366 floor) but never runs past a comfortable
        // form measure on a wider window.
        maxWidth: 720,
        padding: 'var(--space-6)',
        background: 'var(--surface-card)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        {/* h3: the screen title and the rail heading are the page's two h2s. */}
        <h3 style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-lg)', fontWeight: 'var(--weight-bold)', color: 'var(--text-strong)', margin: 0 }}>
          {title}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  )
}
