// @vitest-environment jsdom
// tests/renderer/screens/onboarding/FirstRunWizard.test.tsx
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

const setShop = vi.fn().mockResolvedValue(undefined)
const deposit = vi.fn().mockResolvedValue({ id: 1 })
const createItem = vi.fn().mockResolvedValue({ id: 1 })
const complete = vi.fn().mockResolvedValue({ done: true })
vi.mock('../../../../src/renderer/lib/trpc', () => ({
  trpc: {
    settings: { setShop: { useMutation: () => ({ mutateAsync: setShop }) } },
    cash: { deposit: { useMutation: () => ({ mutateAsync: deposit }) } },
    inventory: { createItem: { useMutation: () => ({ mutateAsync: createItem }) } },
    onboarding: { completeFirstRun: { useMutation: () => ({ mutateAsync: complete }) } },
  },
}))

import { FirstRunWizard } from '../../../../src/renderer/screens/onboarding/FirstRunWizard'

it('walks all four steps and persists shop + opening drawer + completes', async () => {
  render(<FirstRunWizard onDone={() => {}} />)
  expect(screen.getByText('أهلًا بيك في يومية — 4 خطوات وتبدأ')).toBeTruthy()

  fireEvent.change(screen.getByLabelText('اسم المحل'), { target: { value: 'محل الحاج سامي' } })
  fireEvent.click(screen.getByText('التالي')) // -> drawer

  fireEvent.change(screen.getByLabelText('كام في الدرج دلوقتي؟'), { target: { value: '500.00' } })
  fireEvent.click(screen.getByText('التالي')) // -> items
  fireEvent.click(screen.getByText('التالي')) // -> printer
  fireEvent.click(screen.getByText('ابدأ الشغل'))

  await waitFor(() => expect(complete).toHaveBeenCalledOnce())
  expect(setShop).toHaveBeenCalledWith({ name: 'محل الحاج سامي' })
  expect(deposit).toHaveBeenCalledWith({ amount: 50000 }) // 500.00 ج.م = 50000 قرش
})

it('blocks advancing past step one without a shop name', () => {
  render(<FirstRunWizard onDone={() => {}} />)
  fireEvent.click(screen.getByText('التالي'))
  // still on step 1: the shop-name field is still present
  expect(screen.getByLabelText('اسم المحل')).toBeTruthy()
})

it('renders the four-step indicator with the current step (المحل) emphasized on first render', () => {
  render(<FirstRunWizard onDone={() => {}} />)
  // all four step labels are present, in the flow order
  for (const label of ['المحل', 'الخزنة', 'الأصناف', 'الطابعة']) {
    expect(screen.getByText(label)).toBeTruthy()
  }
  // step 0 is المحل — it is the emphasized one (brand color + bold weight)
  const current = screen.getByText('المحل')
  expect(current.style.color).toBe('var(--brand)')
  expect(current.style.fontWeight).toBe('var(--weight-bold)')
  // a later step is muted, not emphasized
  const other = screen.getByText('الطابعة')
  expect(other.style.color).toBe('var(--text-muted)')
})

it('shows a recoverable amber nudge (role=status, not alert) on an empty-name next, and clears it on typing', () => {
  render(<FirstRunWizard onDone={() => {}} />)
  // no nudge yet
  expect(screen.queryByRole('status')).toBeNull()
  // next with an empty shop name → the nudge appears and we stay on step 0
  fireEvent.click(screen.getByText('التالي'))
  const nudge = screen.getByRole('status')
  expect(nudge.textContent).toBe('اكتب اسم المحل الأول')
  // it is a status, never an alert (recoverable, non-blocking)
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.getByLabelText('اسم المحل')).toBeTruthy()
  // typing a name clears the nudge, then next advances off step 0
  fireEvent.change(screen.getByLabelText('اسم المحل'), { target: { value: 'محل' } })
  expect(screen.queryByRole('status')).toBeNull()
  fireEvent.click(screen.getByText('التالي'))
  expect(screen.getByLabelText('كام في الدرج دلوقتي؟')).toBeTruthy()
})

it('calls createItem with the frozen ItemInput shape (no as-any) when an item is added', async () => {
  render(<FirstRunWizard onDone={() => {}} />)
  fireEvent.change(screen.getByLabelText('اسم المحل'), { target: { value: 'محل' } })
  fireEvent.click(screen.getByText('التالي'))   // -> drawer
  fireEvent.click(screen.getByText('التالي'))   // -> items
  fireEvent.change(screen.getByLabelText('اسم الصنف'), { target: { value: 'عباية' } })
  fireEvent.change(screen.getByLabelText('سعر البيع'), { target: { value: '120.00' } })
  fireEvent.click(screen.getByText('ضيف صنف'))
  fireEvent.click(screen.getByText('التالي'))   // -> printer
  fireEvent.click(screen.getByText('ابدأ الشغل'))
  await waitFor(() => expect(createItem).toHaveBeenCalledOnce())
  // the wizard passes the real required ItemInput fields — price in قرش, unit filled. NOTE: createItem's
  // input has NO `type` field (the router hardcodes type='simple' internally), so the wizard must NOT send it.
  expect(createItem).toHaveBeenCalledWith({ name: 'عباية', price: 12000, unit: 'قطعة' })
})

it('does not double-post the opening drawer deposit on a rapid double-click', async () => {
  setShop.mockClear()
  deposit.mockClear()
  createItem.mockClear()
  complete.mockClear()
  const onDone = vi.fn()
  render(<FirstRunWizard onDone={onDone} />)
  fireEvent.change(screen.getByLabelText('اسم المحل'), { target: { value: 'محل الحاج سامي' } })
  fireEvent.click(screen.getByText('التالي')) // -> drawer

  fireEvent.change(screen.getByLabelText('كام في الدرج دلوقتي؟'), { target: { value: '500.00' } })
  fireEvent.click(screen.getByText('التالي')) // -> items
  fireEvent.click(screen.getByText('التالي')) // -> printer

  const finishButton = screen.getByText('ابدأ الشغل')
  // Both clicks share ONE outer act(): nested-act semantics defer React's per-click flush to the
  // outermost act, so no re-render happens between the two synchronous clicks — `busy`/`disabled` stay
  // stale, so a state-only guard (or disabled-button alone) would let the second click through (2 calls).
  // Only the synchronous `submitting.current` ref, mutated before the first await, blocks it (1 call).
  act(() => {
    fireEvent.click(finishButton)
    fireEvent.click(finishButton)
  })

  await waitFor(() => expect(onDone).toHaveBeenCalledOnce())
  expect(deposit).toHaveBeenCalledTimes(1)
})

it('surfaces a finish error instead of soft-locking when a mutation rejects', async () => {
  setShop.mockRejectedValueOnce(new Error('boom'))
  const onDone = vi.fn()
  render(<FirstRunWizard onDone={onDone} />)
  fireEvent.change(screen.getByLabelText('اسم المحل'), { target: { value: 'محل' } })
  fireEvent.click(screen.getByText('التالي')) // -> drawer
  fireEvent.click(screen.getByText('التالي')) // -> items
  fireEvent.click(screen.getByText('التالي')) // -> printer
  fireEvent.click(screen.getByText('ابدأ الشغل'))

  await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy())
  expect(screen.getByRole('alert').textContent).toBe('حصل خطأ، جرّب تاني')
  expect(onDone).not.toHaveBeenCalled()
  // wizard stays mounted and interactive — no soft-lock
  expect(screen.getByRole('dialog', { name: 'أهلًا بيك في يومية — 4 خطوات وتبدأ' })).toBeTruthy()
})
