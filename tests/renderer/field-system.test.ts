import { readdirSync, readFileSync } from 'fs'
import { join, relative, sep } from 'path'
import { it, expect } from 'vitest'

// Guards the CSS half of the field system — the part jsdom cannot see and TS prop types cannot reach.
//
// Three things went wrong before this guard existed and must not come back:
//  1. --text-placeholder was defined and never used, so ~55 fields drew Chromium's cold default gray
//     on the warm paper fill (the one thing PRODUCT's anti-references single out).
//  2. The 3px focus ring landed on the bare inner <input> instead of the 48px shell, because the shell
//     hard-coded `boxShadow: 'none'` inline (inline always beats a stylesheet rule).
//  3. Fields were hand-rolled outside the component contract, at the wrong height and without labels.

const RENDERER_DIR = join(process.cwd(), 'src', 'renderer')
const COMPONENTS_CSS = join(RENDERER_DIR, 'styles', 'components.css')
const INDEX_CSS = join(RENDERER_DIR, 'styles', 'index.css')

function read(path: string): string {
  return readFileSync(path, 'utf8')
}

function sourceFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...sourceFiles(full))
    else if (entry.name.endsWith('.tsx')) out.push(full)
  }
  return out
}

function toPosix(p: string): string {
  return p.split(sep).join('/')
}

it('styles every placeholder with the warm placeholder token', () => {
  const css = read(COMPONENTS_CSS)
  expect(css).toMatch(/::placeholder/)
  expect(css).toMatch(/color:\s*var\(--text-placeholder\)/)
  // Firefox/older UA sheets apply their own opacity to placeholders; without this the chosen
  // color renders lighter than the token and drops below AA.
  expect(css).toMatch(/opacity:\s*1/)
})

it('puts the focus ring on the field shell and suppresses the inner control ring', () => {
  const css = read(COMPONENTS_CSS)
  expect(css).toMatch(/\.yomeya-field:has\(\s*(input|:)[^)]*focus-visible\s*\)/)
  expect(css).toMatch(/box-shadow:\s*var\(--ring-focus\)/)
  // The bare inner input inherits base.css's :focus-visible ring, which would draw a second halo
  // tightly around the text line, inset within the 48px shell.
  expect(css).toMatch(/\.yomeya-field\s*(>|input)[\s\S]*?focus-visible[\s\S]*?box-shadow:\s*none/)
})

it('gives an invalid field the danger ring rather than the indigo one', () => {
  expect(read(COMPONENTS_CSS)).toMatch(/box-shadow:\s*var\(--ring-danger\)/)
})

it('rests a sunken field on the inset shadow the elevation scale reserves for it', () => {
  expect(read(COMPONENTS_CSS)).toMatch(/box-shadow:\s*var\(--shadow-inset\)/)
})

it('loads components.css after the base reset it overrides', () => {
  const css = read(INDEX_CSS)
  const base = css.indexOf('tokens/base.css')
  const components = css.indexOf('components.css')
  expect(base).toBeGreaterThan(-1)
  expect(components).toBeGreaterThan(base)
})

it('never hard-codes a box-shadow on a field shell (it would beat the focus rule)', () => {
  const violations: string[] = []
  for (const path of sourceFiles(RENDERER_DIR)) {
    const src = readFileSync(path, 'utf8')
    if (!src.includes('yomeya-field')) continue
    // Any boxShadow in the same file as a field shell is suspect: the stylesheet must own it.
    if (/boxShadow:/.test(src)) violations.push(toPosix(relative(RENDERER_DIR, path)))
  }
  expect(violations).toEqual([])
})

it('uses no type="number" input anywhere (the mouse wheel silently edits the value)', () => {
  const violations: string[] = []
  for (const path of sourceFiles(RENDERER_DIR)) {
    const src = readFileSync(path, 'utf8')
    if (/type=["']number["']/.test(src)) violations.push(toPosix(relative(RENDERER_DIR, path)))
  }
  expect(violations).toEqual([])
})

it('routes every choice control through the field components', () => {
  // The loophole the text-field guard below deliberately left open, now closed: a raw radio,
  // checkbox, or <select> paints cold Chromium chrome at the UA's ~13px on warm paper, at a target
  // far under the 48px floor — which is exactly how PrinterPanel drifted. SegmentedChoice / Toggle /
  // Select own those three, so the native semantics stay and the surface is the app's.
  const violations: string[] = []
  for (const path of sourceFiles(RENDERER_DIR)) {
    const file = toPosix(relative(RENDERER_DIR, path))
    if (file.startsWith('components/forms/')) continue // the choice components themselves
    const src = readFileSync(path, 'utf8')
    for (const match of src.matchAll(/<input\b([\s\S]{0,200}?)(?:\/>|>)/g)) {
      if (/type=["'](?:checkbox|radio)["']/.test(match[1])) violations.push(file)
    }
    if (/<select[\s>]/.test(src)) violations.push(file)
  }
  expect([...new Set(violations)]).toEqual([])
})

it('routes every text-entry field through the field components', () => {
  // A bare <input> in a screen means a field built outside the contract — the exact drift that left
  // ReturnModal at 44px with no labels. Radios and checkboxes are covered by the guard above.
  const violations: string[] = []
  for (const path of sourceFiles(RENDERER_DIR)) {
    const file = toPosix(relative(RENDERER_DIR, path))
    if (file.startsWith('components/forms/')) continue // the field components themselves
    const src = readFileSync(path, 'utf8')
    for (const match of src.matchAll(/<input\b([\s\S]{0,200}?)(?:\/>|>)/g)) {
      const attrs = match[1]
      if (/type=["'](?:checkbox|radio)["']/.test(attrs)) continue
      violations.push(file)
    }
  }
  // InvoiceTable's inline price cell is a deliberate exception: it is a table-cell-sized edit-in-place
  // control, not a form field, and must inherit the cell's exact grid metrics.
  expect([...new Set(violations)]).toEqual(['components/pos/InvoiceTable.tsx'])
})

it('sizes hint and error text at the 16px UI floor', () => {
  const src = readFileSync(join(RENDERER_DIR, 'components', 'forms', 'Input.tsx'), 'utf8')
  // --text-xs is 14px: reserved for dense table meta, never for the message a 48-year-old must read.
  expect(src).not.toMatch(/--text-xs/)
})
