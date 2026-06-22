import * as React from 'react'
import { Input } from './Input'
import { t } from '../../i18n'

export interface SearchBarcodeInputProps {
  value?: string
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
  /** Fired on Enter — the matched item or scanned code. */
  onSubmit?: (value: string) => void
  placeholder?: string
  style?: React.CSSProperties
}

export function SearchBarcodeInput({
  value,
  onChange,
  onSubmit,
  placeholder,
  style = {},
}: SearchBarcodeInputProps): React.JSX.Element {
  return (
    <div style={{ position: 'relative', ...style }}>
      <Input
        icon={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.3-4.3" />
          </svg>
        }
        value={value}
        onChange={onChange}
        prominent
        placeholder={placeholder || t('components.searchBarcode.placeholder')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && onSubmit) onSubmit(e.currentTarget.value)
        }}
        style={{ width: '100%' }}
        aria-label={t('components.searchBarcode.label')}
      />
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          insetInlineEnd: '14px',
          top: '50%',
          transform: 'translateY(-50%)',
          display: 'inline-flex',
          color: 'var(--text-disabled)',
          pointerEvents: 'none',
        }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M3 5v14M7 5v14M11 5v14M15 5v14M19 5v14" />
        </svg>
      </span>
    </div>
  )
}
