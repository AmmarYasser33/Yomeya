import { it, expect } from 'vitest'
import { KEYMAP } from '../../../src/main/lib/keymap'
it('binds the POS function keys', () => {
  expect(KEYMAP.payCash.key).toBe('F2')
  expect(KEYMAP.credit.key).toBe('F3')
  expect(KEYMAP.discount.key).toBe('F4')
  expect(KEYMAP.quickSale.key).toBe('F5')
  expect(KEYMAP.return.key).toBe('F8')
  expect(KEYMAP.closeDay.key).toBe('F9')
  expect(KEYMAP.cancel.key).toBe('Escape')
})
it('scopes closeDay as global and all others as sale', () => {
  expect(KEYMAP.closeDay.scope).toBe('global')
  expect(KEYMAP.payCash.scope).toBe('sale')
  expect(KEYMAP.credit.scope).toBe('sale')
  expect(KEYMAP.discount.scope).toBe('sale')
  expect(KEYMAP.quickSale.scope).toBe('sale')
  expect(KEYMAP.return.scope).toBe('sale')
  expect(KEYMAP.cancel.scope).toBe('sale')
})
