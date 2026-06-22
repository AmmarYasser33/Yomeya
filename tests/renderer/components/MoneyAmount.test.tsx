// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { it, expect } from 'vitest'
import { MoneyAmount } from '../../../src/renderer/components'

it('renders قرش as latin grouped EGP', () => {
  render(<MoneyAmount value={324000} tone="in" />) // 324000 قرش = 3,240.00
  expect(screen.getByText(/3,240\.00/)).toBeTruthy()
})
