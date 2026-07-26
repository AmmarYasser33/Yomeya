// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { it, expect, vi } from 'vitest'
import { SegmentedChoice, Select, Toggle } from '../../../src/renderer/components'

// The three choice controls the settings screen needed and the system did not have. Before them the
// printer panel drew raw <fieldset>/<input type=radio>/<select>: cold Chromium chrome at ~13px on
// warm paper, well under the 48px target floor. These assert the DOM/ARIA half of the contract; the
// CSS half (the ring on the perceived control, no native appearance) is guarded by field-system.

// ---------- SegmentedChoice ----------

const WIDTHS = [
  { value: '80', label: 'إيصال 80 مم' },
  { value: '58', label: 'إيصال 58 مم' },
] as const

it('names the segmented group with its legend so a screen reader announces the question', () => {
  render(
    <SegmentedChoice
      legend="مقاس الإيصال"
      name="width"
      value="80"
      options={WIDTHS}
      onChange={() => {}}
    />,
  )
  expect(screen.getByRole('group', { name: 'مقاس الإيصال' })).toBeTruthy()
})

it('exposes each segment as a real radio carrying its own visible Arabic label', () => {
  render(
    <SegmentedChoice legend="مقاس الإيصال" name="width" value="80" options={WIDTHS} onChange={() => {}} />,
  )
  const on = screen.getByRole('radio', { name: 'إيصال 80 مم' }) as HTMLInputElement
  const off = screen.getByRole('radio', { name: 'إيصال 58 مم' }) as HTMLInputElement
  expect(on.checked).toBe(true)
  expect(off.checked).toBe(false)
  // Icon-only controls are forbidden app-wide: the label text must be in the document, not a title.
  expect(screen.getByText('إيصال 58 مم')).toBeTruthy()
})

it('reports the chosen value, not a DOM event, when a segment is picked', async () => {
  const onChange = vi.fn()
  render(
    <SegmentedChoice legend="مقاس الإيصال" name="width" value="80" options={WIDTHS} onChange={onChange} />,
  )
  await userEvent.click(screen.getByRole('radio', { name: 'إيصال 58 مم' }))
  expect(onChange).toHaveBeenCalledWith('58')
})

it('disables every segment when the group is disabled', () => {
  render(
    <SegmentedChoice legend="مقاس الإيصال" name="width" value="80" options={WIDTHS} onChange={() => {}} disabled />,
  )
  for (const radio of screen.getAllByRole('radio')) {
    expect(radio).toHaveProperty('disabled', true)
  }
})

it('describes the segmented group with its hint', () => {
  render(
    <SegmentedChoice
      legend="مقاس الإيصال"
      name="width"
      value="80"
      options={WIDTHS}
      onChange={() => {}}
      hint="على حسب الطابعة اللي عندك"
    />,
  )
  const group = screen.getByRole('group', { name: 'مقاس الإيصال' })
  const describedBy = group.getAttribute('aria-describedby')
  expect(describedBy).toBeTruthy()
  expect(document.getElementById(describedBy as string)?.textContent).toBe('على حسب الطابعة اللي عندك')
})

// ---------- Toggle ----------

it('names the toggle from its visible label', () => {
  render(<Toggle label="افتح الدرج بعد الطباعة" checked={false} onChange={() => {}} />)
  const box = screen.getByRole('checkbox', { name: 'افتح الدرج بعد الطباعة' }) as HTMLInputElement
  expect(box.checked).toBe(false)
  expect(screen.getByText('افتح الدرج بعد الطباعة')).toBeTruthy()
})

it('reports the next checked state when the toggle is clicked', async () => {
  const onChange = vi.fn()
  render(<Toggle label="افتح الدرج بعد الطباعة" checked={false} onChange={onChange} />)
  await userEvent.click(screen.getByRole('checkbox'))
  expect(onChange).toHaveBeenCalledWith(true)
})

it('describes the toggle with its hint at the 16px floor', () => {
  render(
    <Toggle
      label="افتح الدرج بعد الطباعة"
      hint="الدرج بيفتح لوحده أول ما الإيصال يطلع"
      checked
      onChange={() => {}}
    />,
  )
  const box = screen.getByRole('checkbox')
  const describedBy = box.getAttribute('aria-describedby')
  expect(document.getElementById(describedBy as string)?.textContent).toBe('الدرج بيفتح لوحده أول ما الإيصال يطلع')
})

it('disables the toggle control itself, not just its look', () => {
  render(<Toggle label="افتح الدرج بعد الطباعة" checked={false} onChange={() => {}} disabled />)
  expect(screen.getByRole('checkbox')).toHaveProperty('disabled', true)
})

// ---------- Select ----------

const PRINTERS = [
  { value: 'XP-80C', label: 'XP-80C' },
  { value: 'EPSON TM-T20', label: 'EPSON TM-T20' },
]

it('associates the select with its label', () => {
  render(<Select label="اختر الطابعة" value="XP-80C" options={PRINTERS} onValueChange={() => {}} />)
  expect(screen.getByLabelText('اختر الطابعة')).toBeInstanceOf(HTMLSelectElement)
})

it('reports the chosen option value', async () => {
  const onValueChange = vi.fn()
  render(<Select label="اختر الطابعة" value="XP-80C" options={PRINTERS} onValueChange={onValueChange} />)
  await userEvent.selectOptions(screen.getByLabelText('اختر الطابعة'), 'EPSON TM-T20')
  expect(onValueChange).toHaveBeenCalledWith('EPSON TM-T20')
})

it('renders a placeholder option when nothing is chosen yet', () => {
  render(
    <Select label="اختر الطابعة" value="" options={PRINTERS} onValueChange={() => {}} placeholder="مفيش طابعة متوصلة" />,
  )
  const select = screen.getByLabelText('اختر الطابعة') as HTMLSelectElement
  expect(select.value).toBe('')
  expect(screen.getByRole('option', { name: 'مفيش طابعة متوصلة' })).toBeTruthy()
})

it('wraps the select in the shared field shell and leaves box-shadow to the stylesheet', () => {
  const { container } = render(
    <Select label="اختر الطابعة" value="XP-80C" options={PRINTERS} onValueChange={() => {}} />,
  )
  const shell = container.querySelector('.yomeya-field') as HTMLElement
  expect(shell).not.toBeNull()
  expect(shell.style.boxShadow).toBe('')
})

it('announces a select error politely and marks the control invalid', () => {
  render(
    <Select
      label="اختر الطابعة"
      value=""
      options={PRINTERS}
      onValueChange={() => {}}
      error="اختر طابعة الأول"
    />,
  )
  const select = screen.getByLabelText('اختر الطابعة')
  expect(select.getAttribute('aria-invalid')).toBe('true')
  expect(screen.getByRole('status').textContent).toBe('اختر طابعة الأول')
  expect(screen.queryByRole('alert')).toBeNull()
})

it('renders a disabled select on the sunken fill', () => {
  const { container } = render(
    <Select label="اختر الطابعة" value="" options={[]} onValueChange={() => {}} disabled />,
  )
  expect(screen.getByLabelText('اختر الطابعة')).toHaveProperty('disabled', true)
  expect((container.querySelector('.yomeya-field') as HTMLElement).dataset.disabled).toBe('true')
})
