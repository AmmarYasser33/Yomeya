import { it, expect, vi } from 'vitest'
import { generateStickerSheet, type StickerDeps } from '../../../../src/main/services/onboarding/sticker'

const deps: StickerDeps = {
  toSvg: vi.fn((o) => `<g data-code="${o.bcid}:${o.text}"></g>`),
}

it('lays out one Code128 sticker group per spec inside an svg document', () => {
  const svg = generateStickerSheet(
    [{ label: 'عباية سوداء 54', code: '200001' }, { label: 'عباية كحلي 56', code: '200002' }],
    deps,
  )
  expect(svg.startsWith('<svg')).toBe(true)
  expect(svg).toContain('200001')
  expect(svg).toContain('200002')
  expect(svg).toContain('عباية سوداء 54')
  expect((deps.toSvg as any).mock.calls.every((c: any[]) => c[0].bcid === 'code128')).toBe(true)
})

it('returns an empty-but-valid svg for no specs', () => {
  const svg = generateStickerSheet([], deps)
  expect(svg.startsWith('<svg')).toBe(true)
  expect(svg).toContain('</svg>')
})
