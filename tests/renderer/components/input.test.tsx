// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { it, expect } from 'vitest'
import { Input } from '../../../src/renderer/components'

// The field contract every text/numeric input in the app inherits. These assert the DOM/ARIA side;
// the CSS side (placeholder color, the shell focus ring) is guarded by field-system.test.ts because
// jsdom does not evaluate stylesheets.

it('associates a rendered label with the control', () => {
  render(<Input label="اسم الصنف" />)
  expect(screen.getByLabelText('اسم الصنف')).toBeInstanceOf(HTMLInputElement)
})

it('describes the control with its hint so a screen reader reads it', () => {
  render(<Input label="التلفون" hint="من غير صفر في الأول" />)
  const input = screen.getByLabelText('التلفون')
  const describedBy = input.getAttribute('aria-describedby')
  expect(describedBy).toBeTruthy()
  expect(document.getElementById(describedBy as string)?.textContent).toBe('من غير صفر في الأول')
})

it('marks the control invalid and describes it with the error message', () => {
  render(<Input label="السعر" error="اكتب سعر أكبر من صفر" />)
  const input = screen.getByLabelText('السعر')
  expect(input.getAttribute('aria-invalid')).toBe('true')
  const describedBy = input.getAttribute('aria-describedby')
  expect(document.getElementById(describedBy as string)?.textContent).toBe('اكتب سعر أكبر من صفر')
})

it('announces the error politely — never as an alarming alert', () => {
  render(<Input label="السعر" error="اكتب سعر أكبر من صفر" />)
  // role=status (polite), matching the Toast rule: warnings nudge, they never alarm.
  expect(screen.getByRole('status').textContent).toBe('اكتب سعر أكبر من صفر')
  expect(screen.queryByRole('alert')).toBeNull()
})

it('leaves aria-invalid off a healthy field', () => {
  render(<Input label="اسم الصنف" />)
  expect(screen.getByLabelText('اسم الصنف').getAttribute('aria-invalid')).toBeNull()
})

it('an error replaces the hint in one description node (never two)', () => {
  render(<Input label="السعر" hint="بالجنيه" error="اكتب سعر أكبر من صفر" />)
  const input = screen.getByLabelText('السعر')
  const ids = (input.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean)
  expect(ids).toHaveLength(1)
  expect(document.getElementById(ids[0])?.textContent).toBe('اكتب سعر أكبر من صفر')
})

it('declares a numeric field numeric so the OS offers digits', () => {
  render(<Input label="الكمية" numeric />)
  expect(screen.getByLabelText('الكمية').getAttribute('inputmode')).toBe('decimal')
})

it('lets a caller override the numeric inputMode', () => {
  render(<Input label="الباركود" numeric inputMode="numeric" />)
  expect(screen.getByLabelText('الباركود').getAttribute('inputmode')).toBe('numeric')
})

it('leaves inputMode alone on a text field', () => {
  render(<Input label="اسم الصنف" />)
  expect(screen.getByLabelText('اسم الصنف').getAttribute('inputmode')).toBeNull()
})

it('does not spellcheck Arabic names', () => {
  render(<Input label="اسم العميل" />)
  expect(screen.getByLabelText('اسم العميل').getAttribute('spellcheck')).toBe('false')
})

it('marks the shell so the stylesheet can own its focus ring and inset', () => {
  const { container } = render(<Input label="اسم الصنف" />)
  const shell = container.querySelector('.yomeya-field')
  expect(shell).not.toBeNull()
  // The stylesheet owns box-shadow entirely — an inline value would beat the :focus rule.
  expect((shell as HTMLElement).style.boxShadow).toBe('')
})

it('flags the shell prominent and invalid so CSS can pick the right shadow', () => {
  const { container } = render(<Input label="بحث" prominent error="مش موجود" />)
  const shell = container.querySelector('.yomeya-field') as HTMLElement
  expect(shell.dataset.prominent).toBe('true')
  expect(shell.dataset.invalid).toBe('true')
})

it('renders a disabled field on the sunken fill with disabled ink', () => {
  const { container } = render(<Input label="اسم الصنف" disabled />)
  const shell = container.querySelector('.yomeya-field') as HTMLElement
  expect(shell.dataset.disabled).toBe('true')
  expect(screen.getByLabelText('اسم الصنف')).toHaveProperty('disabled', true)
})
