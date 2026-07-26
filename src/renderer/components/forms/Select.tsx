import * as React from 'react'

export interface SelectOption {
  value: string
  label: string
}

export interface SelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'style' | 'onChange' | 'children'> {
  label?: string
  hint?: string
  /** Error message — turns the border red, marks the control invalid, replaces the hint. */
  error?: string
  options: readonly SelectOption[]
  /** Shown as the empty choice while `value` is '' (e.g. "no printer connected"). */
  placeholder?: string
  value: string
  /** Receives the chosen value, never a DOM event. */
  onValueChange: (value: string) => void
  style?: React.CSSProperties
}

function Chevron(): React.JSX.Element {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

/**
 * A native <select> inside the shared 48px field shell: the list itself stays the OS dropdown Hag
 * Sami already knows, while the closed control matches every other field in the app.
 */
export function Select({
  label,
  hint,
  error,
  options,
  placeholder,
  value,
  onValueChange,
  id,
  disabled = false,
  style = {},
  ...rest
}: SelectProps): React.JSX.Element {
  const [focus, setFocus] = React.useState(false)
  const generatedId = React.useId()
  const selectId = id || generatedId
  // One description node, so a screen reader is never read both a stale hint and the error.
  const message = error || hint
  const messageId = `${selectId}-message`

  const showBorder = focus || !!error
  const borderColor = error ? 'var(--money-out-solid)' : 'var(--brand)'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', ...style }}>
      {label && (
        <label
          htmlFor={selectId}
          style={{
            fontFamily: 'var(--font-ui)',
            fontSize: 'var(--text-sm)',
            fontWeight: 'var(--weight-semibold)',
            color: disabled ? 'var(--text-disabled)' : 'var(--text-body)',
          }}
        >
          {label}
        </label>
      )}

      <div
        // The shell owns the focus ring and the sunken inset via components.css. Never set boxShadow.
        className="yomeya-field"
        data-invalid={error ? true : undefined}
        data-disabled={disabled || undefined}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          height: 'var(--control-md)',
          padding: '0 14px',
          background: disabled ? 'var(--surface-sunken)' : focus ? 'var(--surface-card)' : 'var(--surface-sunken)',
          border: `${showBorder ? '1.5px' : '1px'} solid ${
            disabled ? 'var(--border-subtle)' : showBorder ? borderColor : 'transparent'
          }`,
          borderRadius: 'var(--radius-md)',
          cursor: disabled ? 'not-allowed' : undefined,
        }}
      >
        <select
          className="yomeya-select"
          id={selectId}
          value={value}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          onChange={(e) => onValueChange(e.target.value)}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          style={{
            flex: 1,
            minWidth: 0,
            border: 'none',
            outline: 'none',
            background: 'transparent',
            fontFamily: 'var(--font-ui)',
            fontSize: 'var(--text-md)',
            fontWeight: 'var(--weight-medium)',
            color: disabled ? 'var(--text-disabled)' : 'var(--text-strong)',
            cursor: disabled ? 'not-allowed' : 'pointer',
            textOverflow: 'ellipsis',
          }}
          {...rest}
        >
          {(placeholder !== undefined || value === '') && (
            <option value="">{placeholder ?? ''}</option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <span
          aria-hidden="true"
          style={{
            display: 'inline-flex',
            flex: 'none',
            color: disabled ? 'var(--text-disabled)' : 'var(--text-subtle)',
          }}
        >
          <Chevron />
        </span>
      </div>

      {message && (
        <span
          id={messageId}
          // Polite, never an alert: picking the wrong printer is recoverable, and this product nudges.
          role={error ? 'status' : undefined}
          style={{
            fontFamily: 'var(--font-ui)',
            fontSize: 'var(--text-sm)',
            color: error ? 'var(--money-out)' : 'var(--text-subtle)',
          }}
        >
          {message}
        </span>
      )}
    </div>
  )
}
