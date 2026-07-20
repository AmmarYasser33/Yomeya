// @vitest-environment jsdom
// tests/renderer/screens/onboarding/HelpOverlay.test.tsx
import { render, screen, fireEvent } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

const openWhatsappSpy = vi.hoisted(() => vi.fn().mockResolvedValue(undefined))

vi.mock('../../../../src/renderer/lib/trpc', () => ({
  makeTrpcClient: () => ({ system: { openWhatsapp: { mutate: openWhatsappSpy } } }),
}))

import { HelpOverlay } from '../../../../src/renderer/screens/onboarding/HelpOverlay'

it('shows a video for a screen that has a clip', () => {
  const { container } = render(<HelpOverlay screenKey="sale" hasVideo onClose={() => {}} />)
  expect(container.querySelector('video')).not.toBeNull()
})

it('falls back to an empty state when no clip exists', () => {
  render(<HelpOverlay screenKey="sale" hasVideo={false} onClose={() => {}} />)
  expect(screen.getByText('لسه مفيش فيديو للشاشة دي')).toBeTruthy()
})

it('closes on Escape', () => {
  const onClose = vi.fn()
  render(<HelpOverlay screenKey="sale" hasVideo onClose={onClose} />)
  fireEvent.keyDown(window, { key: 'Escape' })
  expect(onClose).toHaveBeenCalledOnce()
})

it('sends a WhatsApp prefill mentioning the screen when no video exists', () => {
  render(<HelpOverlay screenKey="sale" hasVideo={false} onClose={() => {}} />)
  fireEvent.click(screen.getByText('ابعتلنا على واتساب'))
  expect(openWhatsappSpy).toHaveBeenCalledOnce()
  const arg = openWhatsappSpy.mock.calls[0][0] as { text: string }
  expect(arg.text).toContain('sale')
})
