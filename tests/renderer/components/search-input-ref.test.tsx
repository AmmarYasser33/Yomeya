// @vitest-environment jsdom
import { render } from '@testing-library/react'
import * as React from 'react'
import { it, expect } from 'vitest'
import { SearchBarcodeInput } from '../../../src/renderer/components'

// The sale screen's "type anywhere → search" needs to move focus into the box programmatically,
// so the search field must forward a ref down to its underlying <input>.
it('forwards a ref to the underlying input so it can be focused programmatically', () => {
  const ref = React.createRef<HTMLInputElement>()
  render(<SearchBarcodeInput ref={ref} placeholder="بحث" />)
  expect(ref.current).toBeInstanceOf(HTMLInputElement)
  ref.current?.focus()
  expect(document.activeElement).toBe(ref.current)
})
