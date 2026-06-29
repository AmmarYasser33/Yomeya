import * as React from 'react'

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'style'> {
  /** Field label rendered above the control. */
  label?: string
  /** Helper text below the field. */
  hint?: string
  /** Error message — turns the border/hint red. */
  error?: string
  /** Leading icon node. */
  icon?: React.ReactNode
  /** Use tabular LTR numeric font (money / quantities). */
  numeric?: boolean
  /** Trailing suffix node, e.g. a currency label. */
  suffix?: React.ReactNode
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
    prominent = false,
    id,
    style = {},
    ...rest
  },
  ref,
) {
  const [focus, setFocus] = React.useState(false)
  const generatedId = React.useId()
  const inputId = id || generatedId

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
            color: 'var(--text-body)',
          }}
        >
          {label}
        </label>
      )}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          height: 'var(--control-md)',
          padding: '0 14px',
          background: focus ? 'var(--surface-card)' : restBg,
          border: `${showBorder ? '1.5px' : '1px'} solid ${showBorder ? borderColor : restBorder}`,
          borderRadius: 'var(--radius-md)',
          boxShadow: 'none',
          transition: 'border-color var(--duration-fast), background var(--duration-fast)',
        }}
      >
        {icon && (
          <span
            style={{ display: 'inline-flex', width: 22, height: 22, color: 'var(--text-subtle)', flex: 'none' }}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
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
            color: 'var(--text-strong)',
            direction: numeric ? 'ltr' : 'rtl',
            textAlign: numeric ? 'left' : 'right',
            fontVariantNumeric: numeric ? 'tabular-nums lining-nums' : 'normal',
          }}
          {...rest}
        />
        {suffix && (
          <span
            style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--text-subtle)', flex: 'none' }}
          >
            {suffix}
          </span>
        )}
      </div>
      {(hint || error) && (
        <span
          style={{
            fontFamily: 'var(--font-ui)',
            fontSize: 'var(--text-xs)',
            color: error ? 'var(--money-out)' : 'var(--text-subtle)',
          }}
        >
          {error || hint}
        </span>
      )}
    </div>
  )
})
