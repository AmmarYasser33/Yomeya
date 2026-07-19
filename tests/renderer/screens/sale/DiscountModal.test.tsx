// @vitest-environment jsdom
// tests/renderer/screens/sale/DiscountModal.test.tsx
import { render, screen, fireEvent } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

import { DiscountModal } from '../../../../src/renderer/screens/sale/DiscountModal'

it('percent apply: default percent mode, typed value → onApply(percent, integer)', () => {
  const onApply = vi.fn()
  render(
    <DiscountModal
      open
      subtotal={20000}
      value={0}
      onApply={onApply}
      onClear={vi.fn()}
      onClose={vi.fn()}
    />,
  )
  fireEvent.change(screen.getByLabelText('قيمة الخصم'), { target: { value: '10' } })
  expect(screen.getByText('20.00')).toBeTruthy() // preview: discount 2000 قرش
  expect(screen.getByText('180.00')).toBeTruthy() // new total 18000 قرش
  fireEvent.click(screen.getByRole('button', { name: 'طبّق الخصم' }))
  expect(onApply).toHaveBeenCalledTimes(1)
  expect(onApply).toHaveBeenCalledWith('percent', 10)
})

it('amount apply: switching to amount mode parses piastres via parseMoney', () => {
  const onApply = vi.fn()
  render(
    <DiscountModal
      open
      subtotal={20000}
      value={0}
      onApply={onApply}
      onClear={vi.fn()}
      onClose={vi.fn()}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'مبلغ بالجنيه' }))
  fireEvent.change(screen.getByLabelText('قيمة الخصم'), { target: { value: '50' } })
  fireEvent.click(screen.getByRole('button', { name: 'طبّق الخصم' }))
  expect(onApply).toHaveBeenCalledTimes(1)
  expect(onApply).toHaveBeenCalledWith('amount', 5000)
})

it('invalid percent values disable apply: 0, 150, and empty', () => {
  render(
    <DiscountModal
      open
      subtotal={20000}
      value={0}
      onApply={vi.fn()}
      onClear={vi.fn()}
      onClose={vi.fn()}
    />,
  )
  const input = screen.getByLabelText('قيمة الخصم')
  const applyButton = screen.getByRole('button', { name: 'طبّق الخصم' }) as HTMLButtonElement

  fireEvent.change(input, { target: { value: '0' } })
  expect(applyButton.disabled).toBe(true)

  fireEvent.change(input, { target: { value: '150' } })
  expect(applyButton.disabled).toBe(true)

  fireEvent.change(input, { target: { value: '' } })
  expect(applyButton.disabled).toBe(true)
})

it('shows a clear button only when an active discount exists, and it calls onClear', () => {
  const onClear = vi.fn()
  const { rerender } = render(
    <DiscountModal
      open
      subtotal={20000}
      kind="percent"
      value={5}
      onApply={vi.fn()}
      onClear={onClear}
      onClose={vi.fn()}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'شيل الخصم' }))
  expect(onClear).toHaveBeenCalledTimes(1)

  rerender(
    <DiscountModal
      open
      subtotal={20000}
      value={0}
      onApply={vi.fn()}
      onClear={onClear}
      onClose={vi.fn()}
    />,
  )
  expect(screen.queryByRole('button', { name: 'شيل الخصم' })).toBeNull()
})
