export type StickerSpec = { label: string; code: string }
export type StickerDeps = { toSvg: (opts: { bcid: string; text: string; scale: number }) => string }

const COLS = 4
const CELL_W = 160
const CELL_H = 90

export function generateStickerSheet(specs: StickerSpec[], deps: StickerDeps): string {
  const rows = Math.ceil(specs.length / COLS) || 1
  const cells = specs.map((s, i) => {
    const x = (i % COLS) * CELL_W
    const y = Math.floor(i / COLS) * CELL_H
    const bc = deps.toSvg({ bcid: 'code128', text: s.code, scale: 2 })
    const escLabel = s.label.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    return `<g transform="translate(${x},${y})">${bc}<text x="0" y="${CELL_H - 8}" font-family="Cairo" font-size="12">${escLabel}</text></g>`
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${COLS * CELL_W}" height="${rows * CELL_H}" direction="rtl">${cells}</svg>`
}
