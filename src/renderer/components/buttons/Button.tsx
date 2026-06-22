import * as React from 'react'

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode
  variant?: 'primary' | 'secondary' | 'ghost' | 'success' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  icon?: React.ReactNode
  fKey?: string
  fullWidth?: boolean
  disabled?: boolean
}

interface SizeSpec {
  height: string
  padding: string
  font: string
  radius: string
}

interface Palette {
  bg: string
  bgHover: string
  bgActive: string
  fg: string
  border: string
}

const SIZES: Record<NonNullable<ButtonProps['size']>, SizeSpec> = {
  sm: { height: 'var(--control-sm)', padding: '0 16px', font: '15px', radius: 'var(--radius-md)' },
  md: { height: 'var(--control-md)', padding: '0 22px', font: '17px', radius: 'var(--radius-md)' },
  lg: { height: 'var(--control-lg)', padding: '0 28px', font: '19px', radius: 'var(--radius-md)' },
}

const PALETTES: Record<NonNullable<ButtonProps['variant']>, Palette> = {
  primary: { bg: 'var(--brand)', bgHover: 'var(--brand-hover)', bgActive: 'var(--brand-active)', fg: 'var(--text-on-brand)', border: 'transparent' },
  secondary: { bg: 'var(--surface-card)', bgHover: 'var(--paper-200)', bgActive: 'var(--paper-300)', fg: 'var(--text-body)', border: 'var(--border-default)' },
  ghost: { bg: 'transparent', bgHover: 'var(--brand-wash)', bgActive: 'var(--brand-tint)', fg: 'var(--brand)', border: 'transparent' },
  success: { bg: 'var(--money-in-solid)', bgHover: 'var(--green-700)', bgActive: 'var(--green-800)', fg: '#fff', border: 'transparent' },
  danger: { bg: 'var(--money-out-solid)', bgHover: 'var(--red-700)', bgActive: 'var(--red-800)', fg: '#fff', border: 'transparent' },
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon = null,
  fKey,
  fullWidth = false,
  disabled = false,
  type = 'button',
  onClick,
  style = {},
  ...rest
}: ButtonProps): React.JSX.Element {
  const [hover, setHover] = React.useState(false)
  const [active, setActive] = React.useState(false)

  const s = SIZES[size]
  const p = PALETTES[variant]
  const bg = disabled ? 'var(--paper-200)' : active ? p.bgActive : hover ? p.bgHover : p.bg

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => {
        setHover(false)
        setActive(false)
      }}
      onMouseDown={() => setActive(true)}
      onMouseUp={() => setActive(false)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '10px',
        width: fullWidth ? '100%' : 'auto',
        height: s.height,
        padding: s.padding,
        fontFamily: 'var(--font-ui)',
        fontSize: s.font,
        fontWeight: 'var(--weight-bold)',
        lineHeight: 1,
        color: disabled ? 'var(--text-disabled)' : p.fg,
        background: bg,
        border: `1px solid ${disabled ? 'var(--border-subtle)' : p.border}`,
        borderRadius: s.radius,
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition:
          'background var(--duration-fast) var(--ease-standard), transform var(--duration-fast) var(--ease-standard)',
        transform: active && !disabled ? 'translateY(1px)' : 'none',
        userSelect: 'none',
        ...style,
      }}
      {...rest}
    >
      {icon && (
        <span style={{ display: 'inline-flex', width: '1.25em', height: '1.25em' }} aria-hidden="true">
          {icon}
        </span>
      )}
      <span>{children}</span>
      {fKey && (
        <span
          style={{
            fontFamily: 'var(--font-number)',
            fontSize: '0.78em',
            fontWeight: 'var(--weight-semibold)',
            direction: 'ltr',
            padding: '2px 7px',
            borderRadius: 'var(--radius-sm)',
            background:
              variant === 'secondary' || variant === 'ghost' ? 'var(--paper-200)' : 'rgba(255,255,255,0.18)',
            color: 'inherit',
            opacity: 0.92,
          }}
        >
          {fKey}
        </span>
      )}
    </button>
  )
}
