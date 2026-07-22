// @vitest-environment jsdom
// tests/renderer/app/settings/SettingsCard.test.tsx
import { render, screen } from '@testing-library/react'
import { it, expect } from 'vitest'
import { SettingsCard } from '../../../../src/renderer/app/settings/SettingsCard'

it('renders the title as an h2 and shows its children', () => {
  render(
    <SettingsCard title="عنوان تجريبي">
      <div>الطفل</div>
    </SettingsCard>,
  )
  const heading = screen.getByRole('heading', { level: 2 })
  expect(heading.textContent).toBe('عنوان تجريبي')
  expect(screen.getByText('الطفل')).toBeTruthy()
})

it('renders the optional aside slot beside the title', () => {
  render(
    <SettingsCard title="عنوان تجريبي" aside={<span>side</span>}>
      <div>child</div>
    </SettingsCard>,
  )
  expect(screen.getByText('side')).toBeTruthy()
})
