import * as React from 'react'

export interface HeroAmountFieldProps {
  /** The owner's question, e.g. «استلمت كام؟». Rendered as the field's real label. */
  label: string
  /** Raw typed text (parsed by the caller — never a float in the money path). */
  value: string
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void
  placeholder?: string
  /** `md` = the payment modal's cash field (32px figure); `lg` = the day-close count (72px — the
   *  largest figure the owner ever types, and deliberately larger than the invoice total). */
  size?: 'md' | 'lg'
  autoFocus?: boolean
  id?: string
  style?: React.CSSProperties
}

interface HeroSize {
  /** Shell height. */
  height: string
  /** Figure size — the money-is-the-hero scale, never a raw px. */
  font: string
  padding: string
  labelFont: string
}

const SIZES: Record<NonNullable<HeroAmountFieldProps['size']>, HeroSize> = {
  md: { height: 'var(--control-xl)', font: 'var(--text-2xl)', padding: '0 18px', labelFont: 'var(--text-md)' },
  lg: { height: 'var(--control-2xl)', font: 'var(--text-5xl)', padding: '0 22px', labelFont: 'var(--text-lg)' },
}

/**
 * The two biggest money inputs in the product — the cash tendered at payment and the counted cash at
 * day-close. Shares `.yomeya-field` with every other field, so the whole app has one focus treatment,
 * and makes the owner's question a real label instead of a floating caption.
 */
export function HeroAmountField({
  label,
  value,
  onChange,
  onKeyDown,
  placeholder,
  size = 'md',
  autoFocus = false,
  id,
  style = {},
}: HeroAmountFieldProps): React.JSX.Element {
  const generatedId = React.useId()
  const inputId = id || generatedId
  const s = SIZES[size]

  return (
    <div
      // Never set boxShadow here — components.css owns the shell's inset and focus ring.
      className="yomeya-field"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        height: s.height,
        padding: s.padding,
        background: 'var(--surface-raised)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-md)',
        ...style,
      }}
    >
      <label
        htmlFor={inputId}
        style={{
          fontFamily: 'var(--font-ui)',
          fontSize: s.labelFont,
          color: 'var(--text-muted)',
          flex: 'none',
        }}
      >
        {label}
      </label>
      <input
        id={inputId}
        autoFocus={autoFocus}
        inputMode="decimal"
        spellCheck={false}
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        style={{
          // Flexes instead of a fixed width, so a six-figure count shrinks rather than overflowing.
          flex: 1,
          minWidth: 0,
          border: 'none',
          outline: 'none',
          background: 'transparent',
          textAlign: 'left',
          direction: 'ltr',
          fontFamily: 'var(--font-number)',
          fontVariantNumeric: 'tabular-nums lining-nums',
          fontSize: s.font,
          fontWeight: 'var(--weight-extrabold)',
          color: 'var(--text-strong)',
        }}
      />
    </div>
  )
}
