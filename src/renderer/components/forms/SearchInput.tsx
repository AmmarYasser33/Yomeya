import * as React from 'react'
import { Input, type InputProps } from './Input'
import { SearchGlyph, ClearGlyph } from './glyphs'
import { t } from '../../i18n'

export interface SearchInputProps
  extends Omit<InputProps, 'label' | 'icon' | 'action' | 'numeric' | 'suffix' | 'value' | 'onChange' | 'type'> {
  /** Accessible name. Required: a search field carrying only a placeholder has no name at all, and
   *  the placeholder disappears the moment the owner types. Rendered visually when `showLabel`. */
  label: string
  /** Render the label above the field instead of only naming it for assistive tech. */
  showLabel?: boolean
  value: string
  /** The whole query, not a DOM event — so the clear button and Escape can reset it the same way. */
  onQueryChange: (value: string) => void
}

/**
 * The one search treatment in the app: a leading search mark, a labelled clear button, and Escape to
 * step back out of a query without dismissing whatever surrounds it.
 */
export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(
  { label, showLabel = false, value, onQueryChange, onKeyDown, disabled = false, ...rest },
  ref,
) {
  const innerRef = React.useRef<HTMLInputElement | null>(null)
  const setRefs = (el: HTMLInputElement | null) => {
    innerRef.current = el
    if (typeof ref === 'function') ref(el)
    else if (ref) ref.current = el
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(e)
    // A caller with its own Escape ladder (the POS and purchase typeaheads close their dropdown
    // first) owns the key once it has handled it.
    if (e.defaultPrevented) return
    if (e.key !== 'Escape' || value === '') return
    // Clear the query rather than let Escape reach the surrounding modal or the global cancel-sale
    // shortcut. stopImmediatePropagation is required: those listeners sit on window, outside React.
    onQueryChange('')
    e.preventDefault()
    e.nativeEvent.stopImmediatePropagation()
  }

  return (
    <Input
      ref={setRefs}
      type="search"
      label={showLabel ? label : undefined}
      aria-label={showLabel ? undefined : label}
      value={value}
      onChange={(e) => onQueryChange(e.target.value)}
      onKeyDown={handleKeyDown}
      disabled={disabled}
      icon={<SearchGlyph />}
      action={
        value !== '' && !disabled ? (
          <button
            type="button"
            className="yomeya-field-clear"
            aria-label={t('components.search.clear')}
            // Keep the click from stealing focus mid-gesture, then hand focus back so the owner can
            // simply keep typing.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onQueryChange('')
              innerRef.current?.focus()
            }}
          >
            <ClearGlyph />
          </button>
        ) : null
      }
      {...rest}
    />
  )
})
