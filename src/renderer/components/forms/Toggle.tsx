import * as React from 'react'
import { VISUALLY_HIDDEN } from './visuallyHidden'

export interface ToggleProps {
  /** Always-visible Arabic label — the switch is never an unlabelled glyph. */
  label: string
  checked: boolean
  /** Receives the next checked state, never a DOM event. */
  onChange: (checked: boolean) => void
  hint?: string
  disabled?: boolean
  style?: React.CSSProperties
}

/**
 * A single on/off setting as a 48px labelled row with a capsule track. The hint sits OUTSIDE the
 * <label> and is wired with aria-describedby — inside it, the label's accessible name would swallow
 * the hint and a screen reader would read the whole paragraph as the control's name.
 */
export function Toggle({
  label,
  checked,
  onChange,
  hint,
  disabled = false,
  style = {},
}: ToggleProps): React.JSX.Element {
  const generatedId = React.useId()
  const messageId = `${generatedId}-message`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, ...style }}>
      <label
        className="yomeya-toggle"
        data-disabled={disabled || undefined}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'var(--space-4)',
          minHeight: 'var(--control-md)',
          paddingInline: 'var(--space-4)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border-subtle)',
          background: disabled ? 'var(--surface-sunken)' : 'var(--surface-raised)',
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-md)',
          fontWeight: 'var(--weight-medium)',
          color: disabled ? 'var(--text-disabled)' : 'var(--text-body)',
          cursor: disabled ? 'not-allowed' : 'pointer',
        }}
      >
        <span>{label}</span>

        <span
          aria-hidden="true"
          style={{
            position: 'relative',
            flex: 'none',
            width: 46,
            height: 26,
            borderRadius: 'var(--radius-full)',
            background: disabled
              ? 'var(--border-subtle)'
              : checked
                ? 'var(--brand)'
                : 'var(--border-default)',
            transition: 'background var(--duration-fast) var(--ease-standard)',
          }}
        >
          <span
            style={{
              position: 'absolute',
              top: 3,
              // Logical inset, so the knob travels the correct way under RTL.
              insetInlineStart: checked ? 23 : 3,
              width: 20,
              height: 20,
              borderRadius: 'var(--radius-full)',
              background: 'var(--surface-card)',
              boxShadow: 'var(--shadow-xs)',
              transition: 'inset-inline-start var(--duration-fast) var(--ease-standard)',
            }}
          />
        </span>

        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          aria-describedby={hint ? messageId : undefined}
          onChange={(e) => onChange(e.target.checked)}
          style={VISUALLY_HIDDEN}
        />
      </label>

      {hint && (
        <span
          id={messageId}
          style={{
            fontFamily: 'var(--font-ui)',
            fontSize: 'var(--text-sm)',
            color: 'var(--text-subtle)',
          }}
        >
          {hint}
        </span>
      )}
    </div>
  )
}
