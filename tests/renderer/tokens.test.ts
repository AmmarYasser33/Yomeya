import { readFileSync } from 'fs'
import { it, expect } from 'vitest'
const css = readFileSync('src/renderer/styles/tokens/colors.css', 'utf8')
it('defines the semantic money + brand aliases', () => {
  for (const t of ['--money-in', '--money-out', '--warn', '--brand', '--bg-app', '--surface-card'])
    expect(css).toContain(t)
})
