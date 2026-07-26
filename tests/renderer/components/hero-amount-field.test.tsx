// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { it, expect } from 'vitest'
import { HeroAmountField } from '../../../src/renderer/components'

// The two biggest money inputs in the product — «استلمت كام؟» in the payment modal and the counted
// cash at day-close — were both hand-rolled outside the field contract. Neither had an accessible
// name (the question was a <span>), neither had a focus ring on its shell, and the close screen sized
// its figure with a raw 52px. One component now owns both.

it('makes the owner question a real label bound to the control', () => {
  render(<HeroAmountField label="استلمت كام؟" value="" onChange={() => {}} />)
  expect(screen.getByLabelText('استلمت كام؟')).toBeInstanceOf(HTMLInputElement)
})

it('declares itself numeric so the OS offers digits', () => {
  render(<HeroAmountField label="استلمت كام؟" value="" onChange={() => {}} />)
  expect(screen.getByLabelText('استلمت كام؟').getAttribute('inputmode')).toBe('decimal')
})

it('renders the figure in tabular LTR so digits never reshape inside RTL', () => {
  render(<HeroAmountField label="العدّة" value="1234.50" onChange={() => {}} />)
  const input = screen.getByLabelText('العدّة') as HTMLInputElement
  expect(input.style.direction).toBe('ltr')
  expect(input.style.fontVariantNumeric).toBe('tabular-nums lining-nums')
  expect(input.style.fontFamily).toBe('var(--font-number)')
})

it('shares the field shell so it inherits one focus ring for the whole app', () => {
  const { container } = render(<HeroAmountField label="العدّة" value="" onChange={() => {}} />)
  const shell = container.querySelector('.yomeya-field') as HTMLElement
  expect(shell).not.toBeNull()
  expect(shell.style.boxShadow).toBe('')
})

it('sizes both variants from the type and control scales, never a raw px figure', () => {
  const md = render(<HeroAmountField label="استلمت كام؟" value="" onChange={() => {}} />)
  const mdInput = md.getByLabelText('استلمت كام؟') as HTMLInputElement
  expect(mdInput.style.fontSize).toBe('var(--text-2xl)')

  const lg = render(<HeroAmountField label="العدّة" size="lg" value="" onChange={() => {}} />)
  const lgInput = lg.getByLabelText('العدّة') as HTMLInputElement
  // 72px: the day-close count is the largest figure in the product, above the 56px invoice total.
  expect(lgInput.style.fontSize).toBe('var(--text-5xl)')
})

it('never lets a long figure push the label out of the shell', () => {
  const { container } = render(
    <HeroAmountField label="العدّة" size="lg" value="1234567.89" onChange={() => {}} />,
  )
  const input = container.querySelector('input') as HTMLInputElement
  // A fixed pixel width (the old hand-rolled `width: 260`) overflows instead of shrinking.
  expect(input.style.width).not.toMatch(/\d+px/)
  expect(parseFloat(input.style.minWidth)).toBe(0)
})
