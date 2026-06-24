// @vitest-environment jsdom
// tests/renderer/reports-i18n.test.ts
import { it, expect } from 'vitest'
import { t } from '../../src/renderer/i18n'

it('resolves the reports namespace keys', () => {
  expect(t('reports.title')).toBe('التقارير')
  expect(t('reports.question')).toBe('المحل كسبان ولا خسران؟')
  expect(t('reports.pnl.net')).toBe('الصافي — انت كسبان')
  expect(t('reports.list.daySummary')).toBe('ملخص اليوم')
})
