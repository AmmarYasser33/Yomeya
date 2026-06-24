import { readdirSync, readFileSync } from 'fs'
import { join, relative, sep } from 'path'
import { it, expect } from 'vitest'

// Guards modal/overlay centering under RTL. The app runs with <html dir="rtl">, so the LOGICAL
// property `inset-inline-start` resolves to physical `right`. Paired with the PHYSICAL centering
// idiom `transform: translate(-50%, -50%)` it does NOT compose: the box's right edge lands on the
// centre line and the translate then shifts it a further half-width to the physical left. Measured in
// chromium at a 1366px viewport with a 480px box, the centre lands at x=203 instead of 683 — off by
// the full box width, clipping off the left edge. The flex-overlay modals (customers/suppliers) are
// immune, which is why only *some* forms were off-centre. A centred fixed overlay MUST anchor with
// physical `left`/`top`. This scans every renderer .tsx that uses the centring transform and fails if
// it anchors with `insetInlineStart` instead of `left`.

const RENDERER_DIR = join(process.cwd(), 'src', 'renderer')
const CENTER_TRANSFORM = 'translate(-50%, -50%)'

function tsxFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...tsxFiles(full))
    else if (entry.name.endsWith('.tsx')) out.push(full)
  }
  return out
}

const toPosix = (p: string): string => p.split(sep).join('/')

it('every centred fixed overlay anchors with physical left, not the RTL-breaking insetInlineStart', () => {
  const violations: string[] = []
  for (const path of tsxFiles(RENDERER_DIR)) {
    const src = readFileSync(path, 'utf8')
    if (!src.includes(CENTER_TRANSFORM)) continue
    const file = toPosix(relative(RENDERER_DIR, path))
    if (src.includes('insetInlineStart')) {
      violations.push(`${file}: anchors with insetInlineStart (→ physical right under dir=rtl → off-centre)`)
    }
    if (!/left:\s*'50%'/.test(src)) {
      violations.push(`${file}: missing physical \`left: '50%'\` anchor for the centring transform`)
    }
  }
  expect(violations).toEqual([])
})
