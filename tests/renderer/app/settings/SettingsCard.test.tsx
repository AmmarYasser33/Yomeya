// @vitest-environment jsdom
// tests/renderer/app/settings/SettingsCard.test.tsx
import { render, screen } from '@testing-library/react'
import { it, expect } from 'vitest'
import { SettingsCard } from '../../../../src/renderer/app/settings/SettingsCard'

// h3, not h2: the settings screen's own title and its section rail are the page's two h2s, so a
// panel card sits one level under them. The single page h1 is the TopBar question.
it('renders the title as an h3 and shows its children', () => {
  render(
    <SettingsCard title="عنوان تجريبي">
      <div>الطفل</div>
    </SettingsCard>,
  )
  const heading = screen.getByRole('heading', { level: 3 })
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
