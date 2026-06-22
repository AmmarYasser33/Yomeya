// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { it, expect } from 'vitest'
import { Button } from '../../../src/renderer/components'

it('renders the label and the fKey badge', () => {
  render(
    <Button variant="success" fKey="F2">
      تمام البيعة
    </Button>,
  )
  expect(screen.getByRole('button', { name: /تمام البيعة/ })).toBeTruthy()
  expect(screen.getByText('F2')).toBeTruthy()
})
