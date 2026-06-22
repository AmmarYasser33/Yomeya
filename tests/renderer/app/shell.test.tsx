// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { it, expect } from 'vitest'
import { Shell } from '../../../src/renderer/app/Shell'

it('renders an RTL shell with the sale nav label', () => {
  const { container } = render(<Shell />)
  expect(container.querySelector('[dir="rtl"]')).not.toBeNull()
  expect(screen.getByText('البيع')).toBeTruthy()
})
