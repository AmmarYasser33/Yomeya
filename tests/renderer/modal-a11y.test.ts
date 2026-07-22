import { readFileSync } from 'fs'
import { join } from 'path'
import { it, expect } from 'vitest'

// Guards the dialog a11y contract of the hand-built (non-Radix) modals: each must name itself
// (aria-labelledby pointing at its title) and close on Escape (useEscapeToClose). Without this they
// regress to a bare role="dialog" shell that screen readers can't name and keyboard users can't
// dismiss — WCAG 2.1.1 (Keyboard) and 4.1.2 (Name, Role, Value).

const SCREENS = join(process.cwd(), 'src', 'renderer', 'screens')

const MODALS = [
  'customers/NewCustomerModal.tsx',
  'customers/CustomerPicker.tsx',
  'customers/CollectModal.tsx',
  'suppliers/NewSupplierModal.tsx',
  'suppliers/PayModal.tsx',
  'suppliers/NewPurchaseModal.tsx',
  'onboarding/HelpOverlay.tsx',
]

it('every hand-built modal wires aria-labelledby and Escape-to-close', () => {
  const missing: string[] = []
  for (const rel of MODALS) {
    const src = readFileSync(join(SCREENS, ...rel.split('/')), 'utf8')
    if (!src.includes('aria-labelledby={titleId}')) missing.push(`${rel}: missing aria-labelledby`)
    if (!src.includes('id={titleId}')) missing.push(`${rel}: missing title id`)
    if (!src.includes('useEscapeToClose(')) missing.push(`${rel}: missing useEscapeToClose`)
  }
  expect(missing).toEqual([])
})
