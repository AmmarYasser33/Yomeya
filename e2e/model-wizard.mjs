// Proves the model/variant creation wizard (NewModelModal) actually persists a size×color grid
// through inventory.createModel in the BUILT app — the procedure existed fully built and unit-proven
// in Main but had zero UI until this task. Creates a 2-size × 2-color model via the wizard, then
// asserts authoritatively via IPC that MAIN expanded the full cross product (not the renderer) into
// exactly 4 variants.
// Run after `npm run build` with the Electron-ABI binary (`npm run rebuild:electron`):
//   node e2e/model-wizard.mjs
import { _electron as electron } from 'playwright'
import { passFirstRun } from './_first-run.mjs'
import { mkdtempSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE
const fail = (msg) => { console.error(`MODEL-WIZARD E2E FAIL: ${msg}`); process.exit(1) }

const NAV_INVENTORY = 'الأصناف والمخزون'        // nav.inventory
const NEW_MODEL = 'موديل جديد (مقاسات وألوان)' // inventory.newModel
const NAME_LABEL = 'اسم الصنف'                  // inventory.form.name
const PRICE_LABEL = 'سعر البيع'                 // inventory.form.price
const SIZES_LABEL = 'المقاسات'                  // inventory.form.sizes
const COLORS_LABEL = 'الألوان'                  // inventory.form.colors
const NEXT = 'التالي'                            // onboarding.next
const SAVE_MODEL = 'سجّل الموديل'               // inventory.form.saveModel
const SAVED_TOAST = 'اتسجل الموديل'             // inventory.savedModel
const MODEL_NAME = 'قميص اختبار'

const userDataDir = mkdtempSync(join(tmpdir(), 'yomeya-model-'))
const app = await electron.launch({ args: ['out/main/index.js', `--user-data-dir=${userDataDir}`], env })
const errors = []
app.process().stderr?.on('data', (d) => { const s = String(d); if (/error|constraint/i.test(s)) errors.push(`[main] ${s.trim()}`) })
const win = await app.firstWindow()
win.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`))
win.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${m.text()}`) })

await win.waitForLoadState('domcontentloaded')
await win.waitForFunction(() => globalThis.electronTRPC != null, { timeout: 15000 })
await passFirstRun(win) // fresh DB → complete first-run wizard to reach the shell

const ipc = (path, type, input) =>
  win.evaluate(
    ({ path, type, input }) =>
      new Promise((resolve, reject) => {
        const bridge = globalThis.electronTRPC
        const id = (globalThis.__mwId = (globalThis.__mwId || 0) + 1)
        bridge.onMessage((res) => {
          if (!res || res.id !== id) return
          if (res.error) reject(new Error(`${path}: ${JSON.stringify(res.error.json ?? res.error)}`))
          else resolve(res.result.data.json)
        })
        bridge.sendMessage({ method: 'request', operation: { id, type, path, input: input === undefined ? undefined : { json: input } } })
        setTimeout(() => reject(new Error(`${path} timed out`)), 8000)
      }),
    { path, type, input },
  )

// Navigate to inventory and open the model wizard.
await win.locator('nav').getByText(NAV_INVENTORY).click()
await win.getByRole('button', { name: NEW_MODEL }).click()

// Step 0 — basics.
await win.getByLabel(NAME_LABEL, { exact: true }).fill(MODEL_NAME)
await win.getByLabel(PRICE_LABEL, { exact: true }).fill('40')
await win.getByLabel(SIZES_LABEL, { exact: true }).fill('S,M')
await win.getByLabel(COLORS_LABEL, { exact: true }).fill('أحمر,أخضر')
await win.getByRole('button', { name: NEXT }).click()

// Step 1 — preview grid, no per-cell overrides needed — save as-is (Main expands the cross product).
await win.getByRole('button', { name: SAVE_MODEL }).click()
const toastShown = await win.getByText(SAVED_TOAST).first().waitFor({ state: 'visible', timeout: 8000 }).then(() => true).catch(() => false)

// Authoritative checks via IPC: a model row exists, and Main expanded the full 2×2 cross product.
let modelItem = null
try {
  const items = await ipc('inventory.listItems', 'query', {})
  modelItem = Array.isArray(items) ? items.find((it) => it.type === 'model' && it.name === MODEL_NAME) : null
} catch (e) { modelItem = { __error: String(e) } }

let variants = null
if (modelItem && typeof modelItem.id === 'number') {
  try { variants = await ipc('inventory.listVariants', 'query', { itemId: modelItem.id }) } catch (e) { variants = { __error: String(e) } }
}

await app.close()
try { rmSync(userDataDir, { recursive: true, force: true }) } catch {}

let failed = false
const check = (name, ok, detail = '') => { console.log(`  ${ok ? 'OK ' : 'XX '} ${name}${ok ? '' : ` — ${detail}`}`); if (!ok) failed = true }
console.log('Model/variant creation wizard persists the size×color grid:')
check('save shows the success toast', toastShown)
check('a model-type item was created', modelItem != null && modelItem.type === 'model', JSON.stringify(modelItem))
check('Main expanded the full 2×2 cross product (4 variants)', Array.isArray(variants) && variants.length === 4, JSON.stringify(variants))

if (errors.length) { console.log(`\nerrors (${errors.length}):`); for (const e of errors) console.log(`  - ${e}`); failed = true }
else console.log('\nerrors (0)')

if (failed) fail('one or more model-wizard assertions failed (see above)')
console.log('\nMODEL-WIZARD E2E PASS')
process.exit(0)
