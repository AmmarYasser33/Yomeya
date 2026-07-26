import * as React from 'react'
import { Input } from './Input'
import { SearchGlyph, BarcodeGlyph } from './glyphs'
import { t } from '../../i18n'

export interface SearchBarcodeInputProps {
  value?: string
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void
  /** Fired on Enter — the matched item or scanned code. */
  onSubmit?: (value: string) => void
  /** Forwarded before the built-in Enter handling — used for results-list navigation (arrows/Esc). */
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void
  placeholder?: string
  style?: React.CSSProperties
  'aria-expanded'?: boolean
  'aria-controls'?: string
}

export const SearchBarcodeInput = React.forwardRef<HTMLInputElement, SearchBarcodeInputProps>(function SearchBarcodeInput(
  {
    value,
    onChange,
    onSubmit,
    onKeyDown,
    placeholder,
    style = {},
    'aria-expanded': ariaExpanded,
    'aria-controls': ariaControls,
  },
  ref,
) {
  return (
    <Input
      ref={ref}
      icon={<SearchGlyph />}
      // The scanner mark rides in the shell's trailing slot rather than absolutely positioned over
      // it, so a long RTL item name can never run underneath the glyph.
      action={
        <span aria-hidden="true" style={{ display: 'inline-flex', color: 'var(--text-disabled)', flex: 'none' }}>
          <BarcodeGlyph />
        </span>
      }
      value={value}
      onChange={onChange}
      prominent
      placeholder={placeholder || t('components.searchBarcode.placeholder')}
      onKeyDown={(e) => {
        onKeyDown?.(e)
        if (e.defaultPrevented) return
        if (e.key === 'Enter' && onSubmit) onSubmit(e.currentTarget.value)
      }}
      style={{ width: '100%', ...style }}
      aria-label={t('components.searchBarcode.label')}
      role="combobox"
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      aria-autocomplete="list"
    />
  )
})
