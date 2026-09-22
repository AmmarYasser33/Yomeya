import { it, expect } from 'vitest'
import { whatsappActivationText } from '../../../../src/renderer/screens/activation/whatsappText'

it('builds the activation request from the short code and the full fingerprint', () => {
  const fp = 'f'.repeat(64)
  const text = whatsappActivationText('ABCDEF-012345-6789AB', fp)
  expect(text).toContain('ABCDEF-012345-6789AB')
  expect(text).toContain(fp)
  expect(text).not.toContain('{code}')
  expect(text).not.toContain('{fp}')
})
