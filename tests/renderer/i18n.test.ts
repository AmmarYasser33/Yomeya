// @vitest-environment jsdom
// tests/renderer/i18n.test.ts
import { it, expect } from 'vitest'
import { t } from '../../src/renderer/i18n'
it('resolves a dotted key', () => { expect(t('nav.sale')).toBe('البيع') })
