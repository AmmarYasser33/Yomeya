import { readFileSync } from 'fs'
import { basename, dirname, join } from 'path'
import { it, expect } from 'vitest'

// Guards the "one card treatment for every settings panel" invariant: the settings screen stacks the
// panels side-effect-registered in app/settings/index.ts, and each must route its chrome through the
// shared <SettingsCard> rather than hand-rolling (or omitting) a card shell. This scans index.ts for
// every panel it imports, then asserts each panel's source mounts <SettingsCard>. It auto-covers any
// future panel added to index.ts.

const SETTINGS_DIR = join(process.cwd(), 'src', 'renderer', 'app', 'settings')
const INDEX = join(SETTINGS_DIR, 'index.ts')

function panelSpecifiers(indexSrc: string): string[] {
  const specs: string[] = []
  for (const m of indexSrc.matchAll(/['"]([^'"]+)['"]/g)) {
    if (basename(m[1]).endsWith('Panel')) specs.push(m[1])
  }
  return specs
}

it('every registered settings panel routes its chrome through <SettingsCard>', () => {
  const indexSrc = readFileSync(INDEX, 'utf8')
  const specs = panelSpecifiers(indexSrc)
  expect(specs.length).toBeGreaterThan(0)

  const missing: string[] = []
  for (const spec of specs) {
    const file = join(dirname(INDEX), `${spec}.tsx`)
    const src = readFileSync(file, 'utf8')
    if (!src.includes('<SettingsCard')) missing.push(spec)
  }
  expect(missing).toEqual([])
})
