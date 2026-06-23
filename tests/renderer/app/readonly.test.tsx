// @vitest-environment jsdom
// tests/renderer/app/readonly.test.tsx
import { it, expect } from 'vitest'
import { canSell } from '../../../src/renderer/app/Shell'

it('blocks selling in read-only mode but allows it otherwise', () => {
  expect(canSell(true)).toBe(false)
  expect(canSell(false)).toBe(true)
})
