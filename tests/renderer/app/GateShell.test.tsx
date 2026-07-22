// @vitest-environment jsdom
// tests/renderer/app/GateShell.test.tsx
import { render, screen } from '@testing-library/react'
import { it, expect } from 'vitest'

import { GateShell } from '../../../src/renderer/app/GateShell'

it('renders the wordmark, the child content, and a labelled gate region', () => {
  render(
    <GateShell role="dialog" ariaLabel="بوابة">
      <h2>محتوى</h2>
    </GateShell>,
  )
  // brand-surface wordmark chip
  expect(screen.getByText('يومية')).toBeTruthy()
  // the passed child renders inside the white card
  expect(screen.getByText('محتوى')).toBeTruthy()
  // the card carries the role + accessible name the gate screens rely on
  expect(screen.getByRole('dialog', { name: 'بوابة' })).toBeTruthy()
})
