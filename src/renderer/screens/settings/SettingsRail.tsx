import * as React from 'react'
import { BadgeCheck, DatabaseBackup, Printer, ShieldCheck, Store, Wrench } from 'lucide-react'
import { t } from '../../i18n'
// Straight from the registry module, not the side-effect barrel: the rail needs the section list, not
// every panel's registration.
import { SETTINGS_SECTIONS, type SettingsSectionKey } from '../../app/settings/registry'

// A Record over the section union: adding a section without a rail entry is a compile error, the same
// guarantee Shell's ROUTES table gives every nav route.
const SECTION_ICON: Record<SettingsSectionKey, typeof Store> = {
  shop: Store,
  security: ShieldCheck,
  backup: DatabaseBackup,
  printer: Printer,
  program: BadgeCheck,
  tools: Wrench,
}

export function SettingsRail({
  active,
  onSelect,
}: {
  active: SettingsSectionKey
  onSelect: (section: SettingsSectionKey) => void
}): React.JSX.Element {
  const [hovered, setHovered] = React.useState<SettingsSectionKey | null>(null)
  return (
    <nav
      aria-label={t('settings.sectionsHeading')}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-3)',
        background: 'var(--surface-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-sm)',
        padding: 'var(--space-3)',
      }}
    >
      <h2
        style={{
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-xl)',
          fontWeight: 'var(--weight-bold)',
          color: 'var(--text-strong)',
          padding: 'var(--space-1) var(--space-2)',
        }}
      >
        {t('settings.sectionsHeading')}
      </h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
        {SETTINGS_SECTIONS.map((key) => {
          const Icon = SECTION_ICON[key]
          const isActive = active === key
          const isHovered = !isActive && hovered === key
          return (
            <button
              key={key}
              type="button"
              aria-current={isActive}
              onClick={() => onSelect(key)}
              onMouseEnter={() => setHovered(key)}
              onMouseLeave={() => setHovered((h) => (h === key ? null : h))}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 'var(--space-3)',
                width: '100%',
                textAlign: 'start',
                padding: 'var(--space-3)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid transparent',
                cursor: 'pointer',
                fontFamily: 'var(--font-ui)',
                background: isActive
                  ? 'var(--row-active)'
                  : isHovered
                    ? 'var(--brand-wash)'
                    : 'transparent',
                boxShadow: isActive ? 'inset 3px 0 0 0 var(--brand)' : 'none',
              }}
            >
              <Icon
                size={18}
                aria-hidden
                style={{
                  flexShrink: 0,
                  marginTop: 'var(--space-1)',
                  color: isActive ? 'var(--brand)' : 'var(--text-muted)',
                }}
              />
              <span style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', minWidth: 0 }}>
                <span
                  style={{
                    fontSize: 'var(--text-md)',
                    fontWeight: 'var(--weight-bold)',
                    color: 'var(--text-strong)',
                    lineHeight: 1.2,
                  }}
                >
                  {t(`settings.sections.${key}` as const)}
                </span>
                <span
                  style={{
                    fontSize: 'var(--text-sm)',
                    color: 'var(--text-muted)',
                    lineHeight: 1.3,
                  }}
                >
                  {t(`settings.sections.${key}Sub` as const)}
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
