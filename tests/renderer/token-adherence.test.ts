import { readdirSync, readFileSync } from 'fs'
import { join, relative, sep } from 'path'
import { it, expect } from 'vitest'

// Guards the "semantic tokens only (no raw hex/px)" invariant for COLOR literals.
// oxlint cannot run no-restricted-syntax and TS does not see inline-style strings, so this is the
// only automated guard. It scans every renderer .tsx for raw colors (#hex + rgb()/rgba()) and fails
// if any occurrence is not in the ALLOWLIST below. A NEW raw color forces either a token or a
// deliberate, reviewed allowlist edit. (px is intentionally NOT guarded here — decorative pixel
// sizes on the lock keypad / pin dots are out of scope; colors are the priority.)

const RENDERER_DIR = join(process.cwd(), 'src', 'renderer')
const COLOR_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\(/g

// Known decorative, non-semantic color sites. Keyed by the path relative to src/renderer (POSIX
// slashes). Each entry pairs a file with one raw value and a short reason. The test fails if a raw
// color appears that is not listed here, OR (sanity) if a listed file no longer contains its value.
const ALLOWLIST: { file: string; value: string; why: string }[] = [
  // GateShell — translucent white wordmark chip painted on the brand surface (no token for alpha-on-brand)
  { file: 'app/GateShell.tsx', value: 'rgba(255,255,255,0.08)', why: 'wordmark chip fill on brand surface' },
  { file: 'app/GateShell.tsx', value: 'rgba(255,255,255,0.2)', why: 'wordmark chip border on brand surface' },
  // LockScreen — translucent white overlays painted on the brand surface (no token for alpha-on-brand)
  { file: 'app/LockScreen.tsx', value: 'rgba(255,255,255,0.6)', why: 'pin-dot ring on brand surface' },
  { file: 'app/LockScreen.tsx', value: 'rgba(255,255,255,0.2)', why: 'keypad key border on brand surface' },
  { file: 'app/LockScreen.tsx', value: 'rgba(255,255,255,0.08)', why: 'keypad key fill on brand surface' },
  // Sidebar — translucent white overlays on the brand surface
  { file: 'app/Sidebar.tsx', value: 'rgba(255,255,255,0.12)', why: 'active nav-item wash on brand surface' },
  { file: 'app/Sidebar.tsx', value: 'rgba(255,255,255,0.1)', why: 'lock-section divider border on brand surface' },
  // PaymentModal — modal scrim (warm near-black, alpha overlay)
  { file: 'components/pos/PaymentModal.tsx', value: 'rgba(28,22,12,0.42)', why: 'modal overlay scrim' },
  // ReturnModal — modal scrim (same warm near-black, alpha overlay as PaymentModal)
  { file: 'screens/sale/ReturnModal.tsx', value: 'rgba(28,22,12,0.42)', why: 'modal overlay scrim' },
  // NewItemModal — modal scrim (same warm near-black, alpha overlay)
  { file: 'screens/inventory/NewItemModal.tsx', value: 'rgba(28,22,12,0.42)', why: 'modal overlay scrim' },
  // NewModelModal — modal scrim (same warm near-black, alpha overlay)
  { file: 'screens/inventory/NewModelModal.tsx', value: 'rgba(28,22,12,0.42)', why: 'modal overlay scrim' },
  // AdjustStockModal — modal scrim (same warm near-black, alpha overlay)
  { file: 'screens/inventory/AdjustStockModal.tsx', value: 'rgba(28,22,12,0.42)', why: 'modal overlay scrim' },
  // DepositModal — modal scrim (same warm near-black, alpha overlay)
  { file: 'screens/drawer/DepositModal.tsx', value: 'rgba(28,22,12,0.42)', why: 'modal overlay scrim' },
  // OwnerDrawModal — modal scrim (same warm near-black, alpha overlay)
  { file: 'screens/drawer/OwnerDrawModal.tsx', value: 'rgba(28,22,12,0.42)', why: 'modal overlay scrim' },
  // ReverseModal — modal scrim (same warm near-black, alpha overlay)
  { file: 'screens/drawer/ReverseModal.tsx', value: 'rgba(28,22,12,0.42)', why: 'modal overlay scrim' },
  // NewCustomerModal — modal scrim (same warm near-black, alpha overlay)
  { file: 'screens/customers/NewCustomerModal.tsx', value: 'rgba(28,22,12,0.42)', why: 'modal overlay scrim' },
  // CollectModal — modal scrim (same warm near-black, alpha overlay)
  { file: 'screens/customers/CollectModal.tsx', value: 'rgba(28,22,12,0.42)', why: 'modal overlay scrim' },
  // CustomerPicker — modal scrim (same warm near-black, alpha overlay)
  { file: 'screens/customers/CustomerPicker.tsx', value: 'rgba(28,22,12,0.42)', why: 'modal overlay scrim' },
  // NewSupplierModal — modal scrim (same warm near-black, alpha overlay)
  { file: 'screens/suppliers/NewSupplierModal.tsx', value: 'rgba(28,22,12,0.42)', why: 'modal overlay scrim' },
  // PayModal — modal scrim (same warm near-black, alpha overlay)
  { file: 'screens/suppliers/PayModal.tsx', value: 'rgba(28,22,12,0.42)', why: 'modal overlay scrim' },
  // NewPurchaseModal — modal scrim (same warm near-black, alpha overlay)
  { file: 'screens/suppliers/NewPurchaseModal.tsx', value: 'rgba(28,22,12,0.42)', why: 'modal overlay scrim' },
  // HelpOverlay — modal scrim (same warm near-black, alpha overlay)
  { file: 'screens/onboarding/HelpOverlay.tsx', value: 'rgba(28,22,12,0.42)', why: 'modal overlay scrim' },
  // DiscountModal — modal scrim (same warm near-black, alpha overlay)
  { file: 'screens/sale/DiscountModal.tsx', value: 'rgba(28,22,12,0.42)', why: 'modal overlay scrim' },
  // Button — on-color text + translucent ring for solid variants
  { file: 'components/buttons/Button.tsx', value: '#fff', why: 'foreground text on solid success/danger fills' },
  { file: 'components/buttons/Button.tsx', value: 'rgba(255,255,255,0.18)', why: 'focus/press ring on solid fills' },
  // Badge — on-color text for solid badges
  { file: 'components/data-display/Badge.tsx', value: '#fff', why: 'foreground text on solid badge' },
  // VariantPicker — hairline ring around color swatches
  { file: 'components/pos/VariantPicker.tsx', value: 'rgba(0,0,0,0.15)', why: 'swatch hairline ring' },
]

function tsxFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...tsxFiles(full))
    else if (entry.name.endsWith('.tsx')) out.push(full)
  }
  return out
}

function toPosix(p: string): string {
  return p.split(sep).join('/')
}

function isAllowed(file: string, value: string): boolean {
  return ALLOWLIST.some((a) => a.file === file && a.value === value)
}

it('contains no raw color literal outside the explicit allowlist', () => {
  const violations: string[] = []
  for (const path of tsxFiles(RENDERER_DIR)) {
    const file = toPosix(relative(RENDERER_DIR, path))
    const src = readFileSync(path, 'utf8')
    for (const match of src.matchAll(COLOR_RE)) {
      const value = match[0] === 'rgba(' || match[0] === 'rgb(' ? sliceColor(src, match.index ?? 0) : match[0]
      if (!isAllowed(file, value)) violations.push(`${file}: ${value}`)
    }
  }
  expect(violations).toEqual([])
})

it('allowlist has no stale entry (every listed value still appears in its file)', () => {
  const stale: string[] = []
  for (const a of ALLOWLIST) {
    const src = readFileSync(join(RENDERER_DIR, ...a.file.split('/')), 'utf8')
    if (!src.includes(a.value)) stale.push(`${a.file}: ${a.value}`)
  }
  expect(stale).toEqual([])
})

// rgb()/rgba() matches only the prefix; capture the full functional color up to the closing paren so
// the allowlist compares whole values (e.g. "rgba(255,255,255,0.6)").
function sliceColor(src: string, start: number): string {
  const end = src.indexOf(')', start)
  return end === -1 ? src.slice(start) : src.slice(start, end + 1)
}
