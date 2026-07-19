import { it, expect } from 'vitest'
import { hasHelpVideo, HELP_VIDEO_SCREENS } from '../../../../src/renderer/screens/onboarding/help-videos'

it('reports no bundled clip for any screen — the shipped manifest is empty', () => {
  expect(hasHelpVideo('sale')).toBe(false)
})

it('ships an empty Set — the owner drops clips in later', () => {
  expect(HELP_VIDEO_SCREENS).toBeInstanceOf(Set)
  expect(HELP_VIDEO_SCREENS.size).toBe(0)
})
