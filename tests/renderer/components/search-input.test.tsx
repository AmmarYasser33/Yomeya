// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as React from 'react'
import { it, expect, vi } from 'vitest'
import { SearchInput } from '../../../src/renderer/components'

// One search treatment for the whole app. Before this component, "search" was spelled five different
// ways: two proper comboboxes and three plain text fields with no icon, no clear affordance, and — on
// Inventory and the customer picker — no accessible name at all.

function Harness(props: { label?: string; initial?: string }) {
  const [q, setQ] = React.useState(props.initial ?? '')
  return <SearchInput label={props.label ?? 'دوّر على عميل'} value={q} onQueryChange={setQ} />
}

it('always has an accessible name, even with only a placeholder', () => {
  render(<SearchInput label="دوّر باسم الصنف" value="" onQueryChange={() => {}} placeholder="اكتب اسم" />)
  expect(screen.getByRole('searchbox', { name: 'دوّر باسم الصنف' })).toBeInstanceOf(HTMLInputElement)
})

it('hides the clear button while the field is empty', () => {
  render(<Harness />)
  expect(screen.queryByRole('button')).toBeNull()
})

it('offers a labelled clear button once something is typed', async () => {
  const user = userEvent.setup()
  render(<Harness />)
  await user.type(screen.getByRole('searchbox'), 'أحمد')
  const clear = screen.getByRole('button')
  expect(clear.getAttribute('aria-label')).toBeTruthy()
  await user.click(clear)
  expect(screen.getByRole('searchbox')).toHaveProperty('value', '')
})

it('returns focus to the field after clearing, so typing continues', async () => {
  const user = userEvent.setup()
  render(<Harness initial="أحمد" />)
  await user.click(screen.getByRole('button'))
  expect(document.activeElement).toBe(screen.getByRole('searchbox'))
})

it('clears the query on Escape instead of letting it close the surrounding modal', async () => {
  const user = userEvent.setup()
  const onWindowEscape = vi.fn()
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') onWindowEscape() })
  render(<Harness initial="أحمد" />)
  await user.click(screen.getByRole('searchbox'))
  await user.keyboard('{Escape}')
  expect(screen.getByRole('searchbox')).toHaveProperty('value', '')
  expect(onWindowEscape).not.toHaveBeenCalled()
})

it('lets Escape through once the field is already empty, so the modal can still close', async () => {
  const user = userEvent.setup()
  const onWindowEscape = vi.fn()
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') onWindowEscape() })
  render(<Harness />)
  await user.click(screen.getByRole('searchbox'))
  await user.keyboard('{Escape}')
  expect(onWindowEscape).toHaveBeenCalled()
})

it('yields Escape to a caller that handles it first', async () => {
  const user = userEvent.setup()
  const onKeyDown = vi.fn((e: React.KeyboardEvent) => e.preventDefault())
  render(<SearchInput label="بحث" value="أحمد" onQueryChange={() => {}} onKeyDown={onKeyDown} />)
  await user.click(screen.getByRole('searchbox'))
  await user.keyboard('{Escape}')
  expect(onKeyDown).toHaveBeenCalled()
})

it('forwards a ref so a screen can focus the field programmatically', () => {
  const ref = React.createRef<HTMLInputElement>()
  render(<SearchInput ref={ref} label="بحث" value="" onQueryChange={() => {}} />)
  ref.current?.focus()
  expect(document.activeElement).toBe(ref.current)
})

it('carries combobox wiring through for typeahead callers', () => {
  render(
    <SearchInput
      label="بحث"
      value="ش"
      onQueryChange={() => {}}
      role="combobox"
      aria-expanded
      aria-controls="results"
    />,
  )
  const input = screen.getByRole('combobox')
  expect(input.getAttribute('aria-expanded')).toBe('true')
  expect(input.getAttribute('aria-controls')).toBe('results')
})
