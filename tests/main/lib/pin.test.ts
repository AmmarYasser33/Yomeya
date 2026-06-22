import { it, expect } from 'vitest'
import { hashPin, verifyPin } from '../../../src/main/lib/pin'

it('verifies correct and rejects wrong pin', () => {
  const h = hashPin('1234'); expect(verifyPin('1234', h)).toBe(true); expect(verifyPin('0000', h)).toBe(false)
})
