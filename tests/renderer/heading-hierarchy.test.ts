import { readdirSync, readFileSync } from 'fs'
import { join } from 'path'
import { it, expect } from 'vitest'

// Guards the single-H1-per-page rule: the TopBar question is the one page <h1>; every screen titles
// itself with <h2> or lower. A stray <h1> in a screen gives the page two competing titles and makes
// screen-reader heading navigation noisy. Source-scan (the screens render their title conditionally,
// so a render assertion would be flakier than scanning the source).

const SCREENS_DIR = join(process.cwd(), 'src', 'renderer', 'screens')

function tsxFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...tsxFiles(full))
    else if (entry.name.endsWith('.tsx')) out.push(full)
  }
  return out
}

it('no screen component renders an <h1> (the single page h1 is the TopBar question)', () => {
  const offenders: string[] = []
  for (const path of tsxFiles(SCREENS_DIR)) {
    if (/<h1[\s/>]/.test(readFileSync(path, 'utf8'))) offenders.push(path)
  }
  expect(offenders).toEqual([])
})
