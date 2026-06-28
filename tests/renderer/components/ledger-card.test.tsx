// @vitest-environment jsdom
import { render, screen, fireEvent } from '@testing-library/react'
import { it, expect, vi } from 'vitest'
import { LedgerCard } from '../../../src/renderer/components/pos/LedgerCard'

it('clicking the action button collects WITHOUT also triggering the card selection', () => {
  const onClick = vi.fn()
  const onAction = vi.fn()
  render(<LedgerCard name="الحاج سامي" balance={45000} type="customer" onClick={onClick} onAction={onAction} />)
  fireEvent.click(screen.getByRole('button', { name: 'سدّد' }))
  expect(onAction).toHaveBeenCalledTimes(1)
  expect(onClick).not.toHaveBeenCalled() // the click must not bubble to the card
})

it('clicking the card body still selects', () => {
  const onClick = vi.fn()
  render(<LedgerCard name="الحاج سامي" balance={45000} type="customer" onClick={onClick} onAction={vi.fn()} />)
  fireEvent.click(screen.getByText('الحاج سامي'))
  expect(onClick).toHaveBeenCalledTimes(1)
})
