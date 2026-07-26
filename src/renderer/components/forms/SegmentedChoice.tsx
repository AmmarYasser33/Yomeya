import * as React from 'react'
import { VISUALLY_HIDDEN } from './visuallyHidden'

export interface SegmentedChoiceOption<T extends string> {
  value: T
  label: string
}

export interface SegmentedChoiceProps<T extends string> {
  /** The owner's question, rendered as a real <legend> — the group's accessible name. */
  legend: string
  /** Shared radio name: one group per question. */
  name: string
  value: T
  options: readonly SegmentedChoiceOption<T>[]
  /** Receives the chosen value, never a DOM event. */
  onChange: (value: T) => void
  hint?: string
  disabled?: boolean
  style?: React.CSSProperties
}

/**
 * A two-or-three-way pick, expressed as native radios inside 48px labelled segments — so the
 * keyboard arrows, the group name, and the checked semantics are the browser's, while the surface is
 * the app's. Never a bare <input type="radio">: the raw control paints cold Chromium chrome at ~13px
 * on warm paper, far under the touch floor.
 */
export function SegmentedChoice<T extends string>({
  legend,
  name,
  value,
  options,
  onChange,
  hint,
  disabled = false,
  style = {},
}: SegmentedChoiceProps<T>): React.JSX.Element {
  const generatedId = React.useId()
  const messageId = `${generatedId}-message`

  return (
    // Block, not flex: a <legend> is laid out specially and does not behave as a flex item.
    <fieldset
      aria-describedby={hint ? messageId : undefined}
      style={{ border: 'none', margin: 0, padding: 0, minInlineSize: 0, ...style }}
    >
      <legend
        style={{
          padding: 0,
          marginBottom: 6,
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-sm)',
          fontWeight: 'var(--weight-semibold)',
          color: disabled ? 'var(--text-disabled)' : 'var(--text-body)',
        }}
      >
        {legend}
      </legend>

      <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
        {options.map((option) => {
          const selected = option.value === value
          return (
            <label
              key={option.value}
              className="yomeya-segment"
              data-selected={selected || undefined}
              data-disabled={disabled || undefined}
              style={{
                position: 'relative',
                flex: 1,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: 'var(--control-md)',
                paddingInline: 'var(--space-4)',
                borderRadius: 'var(--radius-md)',
                // The focused/selected half-step: 1px → 1.5px, so contents never twitch.
                border: `${selected ? '1.5px' : '1px'} solid ${
                  disabled
                    ? 'var(--border-subtle)'
                    : selected
                      ? 'var(--brand)'
                      : 'var(--border-default)'
                }`,
                background: disabled
                  ? 'var(--surface-sunken)'
                  : selected
                    ? 'var(--brand-tint)'
                    : 'var(--surface-card)',
                fontFamily: 'var(--font-ui)',
                fontSize: 'var(--text-md)',
                fontWeight: selected ? 'var(--weight-bold)' : 'var(--weight-medium)',
                color: disabled
                  ? 'var(--text-disabled)'
                  : selected
                    ? 'var(--brand)'
                    : 'var(--text-body)',
                cursor: disabled ? 'not-allowed' : 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={selected}
                disabled={disabled}
                onChange={() => onChange(option.value)}
                style={VISUALLY_HIDDEN}
              />
              {option.label}
            </label>
          )
        })}
      </div>

      {hint && (
        <span
          id={messageId}
          style={{
            display: 'block',
            marginTop: 6,
            fontFamily: 'var(--font-ui)',
            // The 16px floor: a hint is a line the owner must be able to read.
            fontSize: 'var(--text-sm)',
            color: 'var(--text-subtle)',
          }}
        >
          {hint}
        </span>
      )}
    </fieldset>
  )
}
