import { readdirSync, readFileSync } from 'fs'
import { join, relative, sep } from 'path'
import { it, expect } from 'vitest'

// Guards the "zero Arabic string literals in components" invariant: all UI text comes from typed i18n
// keys, so the ONLY place Arabic characters belong is the i18n key store. This scans every renderer
// .ts/.tsx (outside i18n/), strips comments (which may legitimately explain code in Arabic), and fails
// if any Arabic-range char survives — catching a hardcoded label before it ships. A NEW functional
// (non-UI-text) Arabic use forces a deliberate, reviewed ALLOWLIST edit.

const RENDERER_DIR = join(process.cwd(), 'src', 'renderer')
const ARABIC_RE = /[؀-ۿ]/

// The ONE known functional (non-UI-text) Arabic use. Keyed by path relative to src/renderer (POSIX
// slashes). An allowlisted file is skipped entirely — it carries no UI-text Arabic, only the regex.
const ALLOWLIST: { file: string; why: string }[] = [
  // NewModelModal splits a sizes/colors input on the Arabic comma via the /[,،]/ regex literal —
  // functional parsing, not user-facing text.
  { file: 'screens/inventory/NewModelModal.tsx', why: 'Arabic-comma split regex /[,،]/ (functional)' },
]

function sourceFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'i18n') continue // the ar.ts key store is the ONE place Arabic text belongs
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...sourceFiles(full))
    else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) out.push(full)
  }
  return out
}

function toPosix(p: string): string {
  return p.split(sep).join('/')
}

// Strip comments before scanning: block comments first (handles single-line /** ... */), then line
// comments to end-of-line. There are no `//` sequences inside string literals in renderer source, so
// this simple strip does not mask any real UI-text literal.
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
}

function isAllowed(file: string): boolean {
  return ALLOWLIST.some((a) => a.file === file)
}

it('contains no Arabic literal outside the allowlist (i18n is the only place Arabic text belongs)', () => {
  const violations: string[] = []
  for (const path of sourceFiles(RENDERER_DIR)) {
    const file = toPosix(relative(RENDERER_DIR, path))
    if (isAllowed(file)) continue
    const src = stripComments(readFileSync(path, 'utf8'))
    for (const line of src.split('\n')) {
      const m = line.match(ARABIC_RE)
      if (m) violations.push(`${file}: ${line.trim()}`)
    }
  }
  expect(violations).toEqual([])
})

it('allowlist has no stale entry (every listed file still contains an Arabic-range char)', () => {
  const stale: string[] = []
  for (const a of ALLOWLIST) {
    const src = readFileSync(join(RENDERER_DIR, ...a.file.split('/')), 'utf8')
    if (!ARABIC_RE.test(src)) stale.push(a.file)
  }
  expect(stale).toEqual([])
})
