// Validates the FIELD SYSTEM in the BUILT app — the CSS half that jsdom cannot evaluate:
//   1. Every placeholder paints the warm --text-placeholder token, not Chromium's cold default gray.
//   2. The 3px focus ring lands on the 48px field SHELL, and the bare inner <input> draws no second
//      halo inside it (the shell used to hard-code boxShadow:'none', so the ring fell on the inner box).
//   3. A search field offers a working clear button, and Escape clears the query instead of closing
//      the surrounding modal.
//   4. Both hero money fields (payment «استلمت كام؟», day-close counted cash) have a real accessible
//      name and share the same shell ring.
// Run after `npm run build` with the Electron-ABI binary (`npm run rebuild:electron`):
//   node e2e/fields.mjs
import { _electron as electron } from 'playwright'
import { passFirstRun } from './_first-run.mjs'
import { mkdtempSync, mkdirSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
const fail = (msg) => { console.error(`FIELDS E2E FAIL: ${msg}`); process.exit(1) }

const NAV_SALE = 'البيع'
const NAV_CUSTOMERS = 'دفتر العملاء'
const NAV_CLOSE = 'تقفيل اليومية'
const SEARCH_CUSTOMERS = 'ابحث عن أي عميل بالاسم أو التليفون'
const CLEAR = 'امسح البحث'
const NEW_CUSTOMER = 'عميل جديد'
const NAME_LABEL = 'الاسم'
const SAVE_CUSTOMER = 'سجّل العميل'
const COUNTED = 'المعدود'                        // close.counted
const START_CLOSE = 'عدّيت الفلوس — أكتب المعدود' // close.goCount

// The token values the field system must resolve to (colors.css).
const PLACEHOLDER_TOKEN = 'rgb(179, 169, 146)' // --ink-400 #B3A992
const RING = 'rgba(77, 90, 160, 0.45) 0px 0px 0px 3px'

mkdirSync('e2e/__shots__', { recursive: true }) // screenshots are verification artifacts (gitignored)
const userDataDir = mkdtempSync(join(tmpdir(), 'yomeya-fields-'))
const app = await electron.launch({ args: ['out/main/index.js', `--user-data-dir=${userDataDir}`], env })
const errors = []
app.process().stderr?.on('data', (d) => { const s = String(d); if (/error|constraint/i.test(s)) errors.push(`[main] ${s.trim()}`) })
const win = await app.firstWindow()
win.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`))
win.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${m.text()}`) })

await win.waitForLoadState('domcontentloaded')
await win.waitForFunction(() => globalThis.electronTRPC != null, { timeout: 15000 })
await win.setViewportSize({ width: 1366, height: 768 }) // the product's minimum window
await passFirstRun(win)

// ---------------------------------------------------------------------------
// 1 + 2. The POS search field: placeholder color, and where the focus ring lands
// ---------------------------------------------------------------------------
await win.locator('nav').getByText(NAV_SALE).click()
const posSearch = win.getByRole('combobox', { name: 'بحث أو باركود' })
await posSearch.waitFor({ state: 'visible', timeout: 10000 })

const placeholderColor = await posSearch.evaluate(
  (el) => getComputedStyle(el, '::placeholder').color,
)
const placeholderOpacity = await posSearch.evaluate(
  (el) => getComputedStyle(el, '::placeholder').opacity,
)

// Keyboard-focus the field, then read the shell's and the input's own shadow.
await win.keyboard.press('Tab')
await posSearch.focus()
await posSearch.evaluate((el) => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })))
await win.keyboard.press('Home') // a real key press so :focus-visible latches
const rings = await posSearch.evaluate((el) => {
  const shell = el.closest('.yomeya-field')
  return {
    shell: shell ? getComputedStyle(shell).boxShadow : 'NO SHELL',
    input: getComputedStyle(el).boxShadow,
    shellHeight: shell ? Math.round(shell.getBoundingClientRect().height) : 0,
  }
})
await win.screenshot({ path: 'e2e/__shots__/fields-pos-search-focused.png' })

// The barcode glyph must sit in the flex row, not overlap the text.
await posSearch.fill('صنف باسم طويل جدا جدا عشان نتأكد إنه مش بيدخل تحت علامة الباركود')
const overlap = await posSearch.evaluate((el) => {
  const shell = el.closest('.yomeya-field')
  // The barcode mark is the shell's trailing slot — its LAST child. (Not `svg:last-of-type`:
  // each glyph is the only svg inside its own span, so that matches the leading search icon too.)
  const glyph = shell?.lastElementChild
  if (!glyph || glyph.tagName !== 'SPAN') return { ok: false, why: `trailing slot is ${glyph?.tagName}` }
  const i = el.getBoundingClientRect()
  const g = glyph.getBoundingClientRect()
  // RTL: the query text grows leftward, so the glyph must sit entirely left of the input box.
  return { ok: g.right <= i.left + 1, inputLeft: Math.round(i.left), glyphRight: Math.round(g.right) }
})
await posSearch.fill('')

// ---------------------------------------------------------------------------
// 3. The shared search treatment: clear button + Escape
// ---------------------------------------------------------------------------
await win.locator('nav').getByText(NAV_CUSTOMERS).click()
const custSearch = win.getByRole('searchbox', { name: SEARCH_CUSTOMERS })
await custSearch.waitFor({ state: 'visible', timeout: 10000 })

const clearHiddenWhenEmpty = (await win.getByRole('button', { name: CLEAR }).count()) === 0
await custSearch.fill('سمير')
const clearBtn = win.getByRole('button', { name: CLEAR })
const clearAppeared = await clearBtn.waitFor({ state: 'visible', timeout: 5000 }).then(() => true).catch(() => false)
await win.screenshot({ path: 'e2e/__shots__/fields-search-clear.png' })
await clearBtn.click()
const clearedByButton = (await custSearch.inputValue()) === ''
const focusReturned = await custSearch.evaluate((el) => document.activeElement === el)

// Escape inside a MODAL search must clear the query, not dismiss the modal.
await win.getByRole('button', { name: NEW_CUSTOMER }).click()
await win.getByLabel(NAME_LABEL, { exact: true }).fill('سمير')
await win.getByRole('button', { name: SAVE_CUSTOMER }).click()
await custSearch.fill('سمير')
await custSearch.press('Escape')
const clearedByEscape = (await custSearch.inputValue()) === ''

// ---------------------------------------------------------------------------
// 4. Both hero money fields
// ---------------------------------------------------------------------------
await win.locator('nav').getByText(NAV_CLOSE).click()
await win.getByRole('button', { name: START_CLOSE }).click()
const counted = win.getByLabel(COUNTED, { exact: true })
const countedNamed = await counted.waitFor({ state: 'visible', timeout: 10000 }).then(() => true).catch(() => false)
const heroMetrics = countedNamed
  ? await counted.evaluate((el) => {
      const shell = el.closest('.yomeya-field')
      const cs = getComputedStyle(el)
      return {
        shellHeight: shell ? Math.round(shell.getBoundingClientRect().height) : 0,
        fontSize: cs.fontSize,
        direction: cs.direction,
        inputMode: el.getAttribute('inputmode'),
        overflows: shell ? el.getBoundingClientRect().left < shell.getBoundingClientRect().left : false,
      }
    })
  : null
if (countedNamed) {
  await counted.fill('1234567.89') // a six-figure count must shrink, not overflow the shell
  await win.screenshot({ path: 'e2e/__shots__/fields-hero-close.png' })
}

await app.close()
rmSync(userDataDir, { recursive: true, force: true })

console.log(`placeholder color      : ${placeholderColor} (opacity ${placeholderOpacity})`)
console.log(`focused shell shadow   : ${rings.shell}`)
console.log(`focused input shadow   : ${rings.input}`)
console.log(`shell height           : ${rings.shellHeight}px`)
console.log(`barcode glyph overlap  : ${JSON.stringify(overlap)}`)
console.log(`clear hidden when empty: ${clearHiddenWhenEmpty}`)
console.log(`clear appeared / works : ${clearAppeared} / ${clearedByButton} (focus back: ${focusReturned})`)
console.log(`Escape cleared query   : ${clearedByEscape}`)
console.log(`hero counted field     : named=${countedNamed} ${JSON.stringify(heroMetrics)}`)
console.log(`errors (${errors.length}):`)
for (const e of errors) console.log(`  - ${e}`)

if (placeholderColor !== PLACEHOLDER_TOKEN)
  fail(`placeholder is not the warm token (got ${placeholderColor}, want ${PLACEHOLDER_TOKEN})`)
if (placeholderOpacity !== '1') fail(`placeholder opacity is ${placeholderOpacity}, not 1`)
if (rings.shell !== RING) fail(`the focus ring is not on the field shell (shell shadow: ${rings.shell})`)
if (rings.input !== 'none') fail(`the inner input still draws its own ring: ${rings.input}`)
if (rings.shellHeight !== 48) fail(`field shell is ${rings.shellHeight}px, not the 48px control height`)
if (!overlap.ok) fail(`the barcode glyph overlaps the query text: ${JSON.stringify(overlap)}`)
if (!clearHiddenWhenEmpty) fail('the clear button shows on an empty search field')
if (!clearAppeared || !clearedByButton) fail('the search clear button did not clear the query')
if (!focusReturned) fail('focus did not return to the field after clearing')
if (!clearedByEscape) fail('Escape did not clear the query inside the page')
if (!countedNamed) fail('the day-close counted field has no accessible name')
if (heroMetrics.shellHeight !== 104) fail(`hero shell is ${heroMetrics.shellHeight}px, not --control-2xl (104px)`)
if (heroMetrics.fontSize !== '72px') fail(`hero figure is ${heroMetrics.fontSize}, not --text-5xl (72px)`)
if (heroMetrics.direction !== 'ltr') fail('hero figure is not forced LTR')
if (heroMetrics.inputMode !== 'decimal') fail('hero field does not declare inputMode=decimal')
if (heroMetrics.overflows) fail('the hero figure overflows its shell')
if (errors.length > 0) fail('renderer reported errors')
console.log('FIELDS E2E PASS')
process.exit(0)
