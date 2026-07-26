import * as React from 'react'

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'style'> {
  /** Field label rendered above the control. */
  label?: string
  /** Helper text below the field. */
  hint?: string
  /** Error message — turns the border/hint red and marks the control invalid. */
  error?: string
  /** Leading icon node. */
  icon?: React.ReactNode
  /** Use tabular LTR numeric font (money / quantities). */
  numeric?: boolean
  /** Trailing suffix node, e.g. a currency label. */
  suffix?: React.ReactNode
  /** Trailing action node rendered inside the shell, e.g. a search clear button. */
  action?: React.ReactNode
  /** Prominent (hero) variant: rests on white with a visible hairline border. */
  prominent?: boolean
  style?: React.CSSProperties
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    hint,
    error,
    icon = null,
    numeric = false,
    suffix = null,
    action = null,
    prominent = false,
    id,
    disabled = false,
    inputMode,
    spellCheck,
    style = {},
    ...rest
  },
  ref,
) {
  const [focus, setFocus] = React.useState(false)
  const generatedId = React.useId()
  const inputId = id || generatedId
  // One description node, so a screen reader is never read both a stale hint and the error.
  const message = error || hint
  const messageId = `${inputId}-message`

  const showBorder = focus || !!error
  const borderColor = error ? 'var(--money-out-solid)' : 'var(--brand)'
  const restBg = prominent ? 'var(--surface-card)' : 'var(--surface-sunken)'
  const restBorder = prominent ? 'var(--border-default)' : 'transparent'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', ...style }}>
      {label && (
        <label
          htmlFor={inputId}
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
        // The shell carries the focus ring and the sunken inset — both live in components.css,
        // because a pseudo-class on a wrapper cannot be expressed inline. Never set boxShadow here.
        className="yomeya-field"
        data-prominent={prominent || undefined}
        data-invalid={error ? true : undefined}
        data-disabled={disabled || undefined}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          height: 'var(--control-md)',
          padding: '0 14px',
          background: disabled ? 'var(--surface-sunken)' : focus ? 'var(--surface-card)' : restBg,
          border: `${showBorder ? '1.5px' : '1px'} solid ${
            disabled ? 'var(--border-subtle)' : showBorder ? borderColor : restBorder
          }`,
          borderRadius: 'var(--radius-md)',
          cursor: disabled ? 'not-allowed' : undefined,
        }}
      >
        {icon && (
          <span
            style={{
              display: 'inline-flex',
              width: 22,
              height: 22,
              color: disabled ? 'var(--text-disabled)' : 'var(--text-subtle)',
              flex: 'none',
            }}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          disabled={disabled}
          // A numeric field says so, so the OS offers digits and the value is soft-validated.
          inputMode={inputMode ?? (numeric ? 'decimal' : undefined)}
          // Arabic names and item titles are not misspellings; the red squiggle is pure noise.
          spellCheck={spellCheck ?? false}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          style={{
            flex: 1,
            minWidth: 0,
            border: 'none',
            outline: 'none',
            background: 'transparent',
            fontFamily: numeric ? 'var(--font-number)' : 'var(--font-ui)',
            fontSize: 'var(--text-md)',
            fontWeight: 'var(--weight-medium)',
            color: disabled ? 'var(--text-disabled)' : 'var(--text-strong)',
            direction: numeric ? 'ltr' : 'rtl',
            textAlign: numeric ? 'left' : 'right',
            fontVariantNumeric: numeric ? 'tabular-nums lining-nums' : 'normal',
            cursor: disabled ? 'not-allowed' : undefined,
          }}
          {...rest}
        />
        {suffix && (
          <span
            style={{
              fontFamily: 'var(--font-ui)',
              fontSize: 'var(--text-sm)',
              color: 'var(--text-subtle)',
              flex: 'none',
            }}
          >
            {suffix}
          </span>
        )}
        {action}
      </div>
      {message && (
        <span
          id={messageId}
          // Polite, never an alert: a wrong price is recoverable, and this product nudges.
          role={error ? 'status' : undefined}
          style={{
            fontFamily: 'var(--font-ui)',
            // The 16px floor holds for the one string the owner most needs to read.
            fontSize: 'var(--text-sm)',
            color: error ? 'var(--money-out)' : 'var(--text-subtle)',
          }}
        >
          {message}
        </span>
      )}
    </div>
  )
})
