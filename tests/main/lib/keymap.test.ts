import { it, expect } from 'vitest'
import { KEYMAP } from '../../../src/main/lib/keymap'
it('binds the POS function keys', () => {
  expect(KEYMAP.payCash.key).toBe('F2'); expect(KEYMAP.closeDay.key).toBe('F9'); expect(KEYMAP.cancel.key).toBe('Escape')
})
