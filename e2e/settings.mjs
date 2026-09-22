// Validates the SETTINGS screen in the BUILT app — the composition and geometry jsdom cannot measure:
//   1. Rail + pane: six named sections, one open at a time, and clicking one swaps the pane. The old
//      screen stacked all seven panels in a 560px column, so finding the printer meant scrolling.
//   2. The safety strip answers «بياناتي في أمان؟» before any click, and each chip jumps to its section.
//   3. The choice controls (segmented / toggle / select) are real 48px controls with the app's own
//      surface — not the ~13px cold Chromium chrome PrinterPanel used to paint on warm paper — and the
//      focus ring lands on the label the owner perceives, never on the 1px hidden radio.
//   4. Restore is disabled with no snapshot, and once one exists it opens a modal that requires a
//      deliberate pick + a red confirm (the confirm is NOT clicked: the preview is the assertion).
//   5. No horizontal page scroll at the 1366×768 floor.
//   6. During the trial the licence panel names its import «فعّل البرنامج» and offers WhatsApp — never the
//      old «نقل الترخيص لجهاز جديد», which promised a transfer that does not exist. The copy toast and the
//      USB row agree about whether a stick took the copy.
//   7. On a shop with no PIN, the sidebar «اقفل الشاشة» opens PIN setup instead of a lock screen that no
//      PIN can open.
// Run after `npm run build` with the Electron-ABI binary (`npm run rebuild:electron`):
//   node e2e/settings.mjs
import { _electron as electron } from 'playwright'
import { passFirstRun } from './_first-run.mjs'
import { mkdtempSync, mkdirSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
const fail = (msg) => { console.error(`SETTINGS E2E FAIL: ${msg}`); process.exit(1) }

const NAV_SETTINGS = 'الإعدادات'
const SECTIONS = ['المحل', 'الأمان', 'النسخ الاحتياطي', 'الطابعة', 'البرنامج', 'أدوات ومساعدة']
const CARD_SHOP = 'بيانات المحل'
const CARD_PRINTER = 'الطابعة'
const CARD_BACKUP = 'النسخ الاحتياطي'
const WIDTH_58 = 'إيصال 58 مم'
const DRAWER_KICK = 'افتح الدرج بعد الطباعة'
const CHOOSE_PRINTER = 'اختر الطابعة'
const SNAPSHOT_NOW = 'خد نسخة دلوقتي'
const RESTORE_OPEN = 'اختار نسخة للاسترجاع'
const RESTORE_CONFIRM = 'نفّذ الاسترجاع'
const SAFETY_GROUP = 'حالة أمان بياناتك'
const LOCK_BOOKS = 'اقفل الدفاتر دلوقتي'
const ACTIVATE_CTA = 'فعّل البرنامج'
const OLD_TRANSFER = 'نقل الترخيص لجهاز جديد'
const SEND_WHATSAPP = 'ابعت الكود على واتساب'
const SNAPSHOT_DONE = 'اتحفظت النسخة'
const SNAPSHOT_LOCAL_ONLY = 'اتحفظت على الجهاز بس — مفيش فلاشة'
const NO_USB_YET = 'لسه ما اتنسختش على فلاشة'
const SIDEBAR_LOCK = 'اقفل الشاشة'
const LOCK_TITLE = 'اكتب الرقم السري'

const RING = 'rgba(77, 90, 160, 0.45) 0px 0px 0px 3px'
const DANGER = 'rgb(192, 57, 43)' // --money-out-solid

mkdirSync('e2e/__shots__', { recursive: true })
const userDataDir = mkdtempSync(join(tmpdir(), 'yomeya-settings-'))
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

await win.locator('nav').getByText(NAV_SETTINGS).click()

// ---------------------------------------------------------------------------
// 1. Rail + pane
// ---------------------------------------------------------------------------
const rail = win.getByRole('navigation', { name: 'أقسام الإعدادات' })
await rail.waitFor({ state: 'visible', timeout: 10000 })
const railSections = []
for (const label of SECTIONS) railSections.push(await rail.getByText(label, { exact: true }).count())

const railWidth = Math.round((await rail.boundingBox()).width)
// The default section is المحل: its card shows and the printer's does not.
const shopOpen = await win.getByText(CARD_SHOP, { exact: true }).count()
const printerClosed = await win.getByText(CHOOSE_PRINTER, { exact: true }).count()
await win.screenshot({ path: 'e2e/__shots__/settings-shop.png' })

await rail.getByText(CARD_PRINTER, { exact: true }).click()
await win.getByLabel(CHOOSE_PRINTER).waitFor({ state: 'visible', timeout: 10000 })
const shopClosedAfterSwap = await win.getByText(CARD_SHOP, { exact: true }).count()
await win.screenshot({ path: 'e2e/__shots__/settings-printer.png' })

// ---------------------------------------------------------------------------
// 2. Choice controls: real geometry, real surface, ring on the perceived control
// ---------------------------------------------------------------------------
const radio58 = win.getByRole('radio', { name: WIDTH_58 })
const segment = await radio58.evaluate((el) => {
  const label = el.closest('label')
  const cs = getComputedStyle(label)
  return {
    height: Math.round(label.getBoundingClientRect().height),
    fontSize: getComputedStyle(label).fontSize,
    background: cs.backgroundColor,
    hiddenRadioWidth: Math.round(el.getBoundingClientRect().width),
  }
})
await radio58.focus()
await win.keyboard.press('Home') // a real key press so :focus-visible latches
const segmentRings = await radio58.evaluate((el) => ({
  label: getComputedStyle(el.closest('label')).boxShadow,
  input: getComputedStyle(el).boxShadow,
}))

// The switch must be MIRRORED: reading starts on the right in RTL, so OFF parks the knob on the right
// and turning it ON travels left. A physical `left` would silently give the Latin direction.
const kick = win.getByRole('checkbox', { name: DRAWER_KICK })
const knobSide = (el) => {
  const row = el.closest('label')
  const track = row.querySelector('span[aria-hidden="true"]')
  const knob = track.firstElementChild
  const t = track.getBoundingClientRect()
  const k = knob.getBoundingClientRect()
  return {
    height: Math.round(row.getBoundingClientRect().height),
    side: k.left + k.width / 2 > t.left + t.width / 2 ? 'right' : 'left',
    checked: el.checked,
    inlineStart: getComputedStyle(knob).insetInlineStart,
    dir: getComputedStyle(knob).direction,
  }
}
const toggle = await kick.evaluate(knobSide)
// Click the row, not the input: the native checkbox is deliberately 1px and clipped, so the label —
// which is what the owner actually presses — is the click target.
const kickRow = win.locator('label.yomeya-toggle').filter({ hasText: DRAWER_KICK })
await kickRow.click()
await win.waitForTimeout(400) // let the state flush and the 120ms travel finish
const toggleOn = await kick.evaluate(knobSide)
await kickRow.click() // back OFF, leaving the config as found

const select = await win.getByLabel(CHOOSE_PRINTER).evaluate((el) => {
  const shell = el.closest('.yomeya-field')
  const cs = getComputedStyle(el)
  return {
    tag: el.tagName,
    shellHeight: shell ? Math.round(shell.getBoundingClientRect().height) : 0,
    appearance: cs.appearance,
    fontSize: cs.fontSize,
    shellShadow: shell ? getComputedStyle(shell).boxShadow : 'NO SHELL',
  }
})

// ---------------------------------------------------------------------------
// 3. Safety strip
// ---------------------------------------------------------------------------
const strip = win.getByRole('group', { name: SAFETY_GROUP })
const stripChips = await strip.getByRole('button').count()
await strip.getByRole('button').nth(1).click() // the license chip → «البرنامج»
const programOpened = await win.getByText('كود الجهاز', { exact: true }).count()
// The WhatsApp button is counted, never clicked: it hands a wa.me link to the OS browser.
const licence = {
  activate: await win.getByRole('button', { name: ACTIVATE_CTA, exact: true }).count(),
  whatsapp: await win.getByRole('button', { name: SEND_WHATSAPP, exact: true }).count(),
  transfer: await win.getByText(OLD_TRANSFER).count(),
}
await win.screenshot({ path: 'e2e/__shots__/settings-program.png' })

// ---------------------------------------------------------------------------
// 4. Restore: disabled with nothing to restore, then a two-step modal
// ---------------------------------------------------------------------------
await rail.getByText(CARD_BACKUP, { exact: true }).click()
const restoreBtn = win.getByRole('button', { name: RESTORE_OPEN })
await restoreBtn.waitFor({ state: 'visible', timeout: 10000 })
// This run has its own user-data dir and the backup root now hangs off it, so a freshly booted
// profile holds no snapshot until a close or the button makes one. The empty-list disabling is
// asserted in jsdom (BackupPanel.test.tsx) where the list can be forced empty; logged here only
// as context.
const snapshotsAtFirstPaint = !(await restoreBtn.isDisabled())

await win.getByRole('button', { name: SNAPSHOT_NOW }).click()
await win.waitForFunction(
  (label) => !Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.trim() === label)?.disabled,
  RESTORE_OPEN,
  { timeout: 20000 },
)
// A stick may or may not be plugged into the machine running this, so the check is that the toast
// and the USB row tell the same story, not which story it is.
await win.getByText(SNAPSHOT_DONE).or(win.getByText(SNAPSHOT_LOCAL_ONLY)).first().waitFor({ state: 'visible', timeout: 10000 })
const snapshotToast = {
  localOnly: await win.getByText(SNAPSHOT_LOCAL_ONLY).count(),
  done: await win.getByText(SNAPSHOT_DONE).count(),
  noUsbRow: await win.getByText(NO_USB_YET).count(),
}
await restoreBtn.click()
const dialog = win.getByRole('dialog')
await dialog.waitFor({ state: 'visible', timeout: 10000 })
const confirmBeforePick = await win.getByRole('button', { name: RESTORE_CONFIRM }).count()
await win.screenshot({ path: 'e2e/__shots__/settings-restore-pick.png' })

await dialog.locator('button').filter({ hasNotText: 'رجوع' }).first().click() // pick the snapshot
const confirm = win.getByRole('button', { name: RESTORE_CONFIRM })
const confirmAppeared = await confirm.waitFor({ state: 'visible', timeout: 10000 }).then(() => true).catch(() => false)
const confirmColor = confirmAppeared ? await confirm.evaluate((el) => getComputedStyle(el).backgroundColor) : null
await win.screenshot({ path: 'e2e/__shots__/settings-restore-preview.png' })
await win.keyboard.press('Escape') // never confirm: the preview is the assertion
const dialogClosed = await dialog.waitFor({ state: 'detached', timeout: 5000 }).then(() => true).catch(() => false)

// ---------------------------------------------------------------------------
// 5. The lock door only exists once a PIN does + no horizontal page scroll
// ---------------------------------------------------------------------------
await rail.getByText('الأمان', { exact: true }).click()
await win.getByLabel('الرقم السري الجديد').waitFor({ state: 'visible', timeout: 10000 })
const lockHiddenWithoutPin = (await win.getByRole('button', { name: LOCK_BOOKS }).count()) === 0

const overflow = await win.evaluate(() => {
  const main = document.querySelector('main')
  return {
    doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    body: document.body.scrollWidth - document.body.clientWidth,
    // A section that fits must not scroll: panes scroll, the page does not.
    mainY: main ? main.scrollHeight - main.clientHeight : -1,
  }
})

// ---------------------------------------------------------------------------
// 7. The sidebar lock on a shop with no PIN
// ---------------------------------------------------------------------------
await win.locator('nav').getByText('البيع', { exact: true }).click()
await win.locator('nav').getByRole('button', { name: SIDEBAR_LOCK }).click()
await win.getByLabel('الرقم السري الجديد').waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
const noPinLock = {
  lockScreen: await win.getByText(LOCK_TITLE, { exact: true }).count(),
  pinSetup: await win.getByLabel('الرقم السري الجديد').count(),
  rail: await win.getByRole('navigation', { name: 'أقسام الإعدادات' }).count(),
}
await win.screenshot({ path: 'e2e/__shots__/settings-no-pin-lock.png' })

await app.close()
rmSync(userDataDir, { recursive: true, force: true })

console.log(`rail sections found      : ${JSON.stringify(railSections)} (width ${railWidth}px)`)
console.log(`shop open / printer shut : ${shopOpen} / ${printerClosed}`)
console.log(`shop closed after swap   : ${shopClosedAfterSwap}`)
console.log(`segment                  : ${JSON.stringify(segment)}`)
console.log(`segment rings            : ${JSON.stringify(segmentRings)}`)
console.log(`toggle off               : ${JSON.stringify(toggle)}`)
console.log(`toggle on                : ${JSON.stringify(toggleOn)}`)
console.log(`select                   : ${JSON.stringify(select)}`)
console.log(`safety chips / program   : ${stripChips} / ${programOpened}`)
console.log(`snapshot at first paint  : ${snapshotsAtFirstPaint}`)
console.log(`confirm before pick      : ${confirmBeforePick} (after pick: ${confirmAppeared}, ${confirmColor})`)
console.log(`dialog closed on Escape  : ${dialogClosed}`)
console.log(`lock hidden without PIN  : ${lockHiddenWithoutPin}`)
console.log(`page overflow            : ${JSON.stringify(overflow)}`)
console.log(`licence panel            : ${JSON.stringify(licence)}`)
console.log(`snapshot toast / USB row : ${JSON.stringify(snapshotToast)}`)
console.log(`no-PIN sidebar lock      : ${JSON.stringify(noPinLock)}`)
console.log(`errors (${errors.length}):`)
for (const e of errors) console.log(`  - ${e}`)

if (railSections.some((n) => n !== 1)) fail(`the rail does not list all six sections exactly once: ${railSections}`)
if (railWidth !== 300) fail(`the rail is ${railWidth}px, not the 300px archetype`)
if (shopOpen !== 1) fail('the default section (المحل) did not render its card')
if (printerClosed !== 0) fail('the printer section rendered while المحل was active — sections are not exclusive')
if (shopClosedAfterSwap !== 0) fail('the shop card stayed mounted after switching to الطابعة')
if (segment.height !== 48) fail(`a segment is ${segment.height}px tall, not the 48px control height`)
if (segment.fontSize !== '18px') fail(`a segment label is ${segment.fontSize}, not the 18px body size`)
if (segment.hiddenRadioWidth > 2) fail(`the native radio is ${segment.hiddenRadioWidth}px wide — it is still painting Chromium chrome`)
if (segmentRings.label !== RING) fail(`the focus ring is not on the segment label: ${segmentRings.label}`)
if (segmentRings.input !== 'none') fail(`the hidden radio still draws its own ring: ${segmentRings.input}`)
if (toggle.height < 48) fail(`the toggle row is ${toggle.height}px, under the 48px target floor`)
if (toggle.side !== 'right') fail(`the switch parks OFF on the ${toggle.side} — RTL reading starts on the right`)
if (toggleOn.side !== 'left') fail(`the switch does not travel left when turned on (it went ${toggleOn.side})`)
if (select.tag !== 'SELECT') fail(`the printer picker is a ${select.tag}, not a native select`)
if (select.shellHeight !== 48) fail(`the select shell is ${select.shellHeight}px, not 48px`)
if (select.appearance !== 'none') fail(`the select still paints native chrome (appearance: ${select.appearance})`)
if (select.fontSize !== '18px') fail(`the select is ${select.fontSize}, not the 18px body size`)
if (stripChips !== 3) fail(`the safety strip has ${stripChips} chips, not three`)
if (programOpened !== 1) fail('the license chip did not open the البرنامج section')
if (confirmBeforePick !== 0) fail('the red confirm was reachable before a snapshot was picked')
if (!confirmAppeared) fail('picking a snapshot did not reveal the confirm step')
if (confirmColor !== DANGER) fail(`the restore confirm is ${confirmColor}, not the destructive red ${DANGER}`)
if (!dialogClosed) fail('Escape did not dismiss the restore dialog')
if (!lockHiddenWithoutPin) fail('the lock action showed with no PIN set — it would strand the owner')
if (overflow.doc > 0 || overflow.body > 0) fail(`the page scrolls horizontally at 1366px: ${JSON.stringify(overflow)}`)
if (overflow.mainY > 0) fail(`a section that fits still scrolls the page vertically by ${overflow.mainY}px`)
if (licence.activate !== 1) fail(`the trial licence panel shows «${ACTIVATE_CTA}» ${licence.activate} times, not once`)
if (licence.whatsapp !== 1) fail('the trial licence panel offers no WhatsApp request')
if (licence.transfer !== 0) fail(`the licence panel still says «${OLD_TRANSFER}»`)
if (snapshotToast.localOnly + snapshotToast.done !== 1) fail(`the copy toast is ambiguous: ${JSON.stringify(snapshotToast)}`)
if (snapshotToast.localOnly === 1 && snapshotToast.noUsbRow !== 1) fail('a local-only copy, yet the USB row claims a stick copy')
if (snapshotToast.done === 1 && snapshotToast.noUsbRow !== 0) fail('the stick took the copy, yet the USB row says it never has')
if (noPinLock.lockScreen !== 0) fail('the sidebar lock showed a lock screen no PIN can open')
if (noPinLock.pinSetup !== 1 || noPinLock.rail !== 1) fail(`the sidebar lock did not land on PIN setup: ${JSON.stringify(noPinLock)}`)
if (errors.length > 0) fail('renderer reported errors')
console.log('SETTINGS E2E PASS')
process.exit(0)
