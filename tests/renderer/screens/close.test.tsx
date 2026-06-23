// @vitest-environment jsdom
// tests/renderer/screens/close.test.tsx
import { it, expect } from 'vitest'
import { diffTone } from '../../../src/renderer/screens/close/CloseScreen'

it('maps the close diff to a semantic tone', () => {
  expect(diffTone(0)).toBe('in')      // مطابق = green
  expect(diffTone(-500)).toBe('out')  // عجز = red
  expect(diffTone(500)).toBe('warn')  // زيادة = amber
})
