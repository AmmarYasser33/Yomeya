// Launches the built Electron app and asserts the renderer actually mounts —
// the white-screen class of bug (CSP-blocked preamble, preload require failure,
// tRPC bridge missing) that unit tests can't see. Run after `npm run build`:
//   node e2e/smoke.mjs
// Requires the Electron-ABI native binary (npm run rebuild:electron).
import { _electron as electron } from 'playwright'

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE // VS Code sets this; it makes Electron run as plain Node

const fail = (msg) => {
  console.error(`SMOKE FAIL: ${msg}`)
  process.exit(1)
}

const app = await electron.launch({ args: ['out/main/index.js'], env })

const errors = []
app.process().stderr?.on('data', (d) => {
  const s = String(d)
  // Chromium GPU-process compositor warnings are environment noise (headless / VM / no GPU)
  // and say nothing about whether the app booted — ignore them so they don't mask a real failure.
  if (/ERROR:gpu[\\/]|GPU state invalid|command_buffer/i.test(s)) return
  if (/preload|error/i.test(s)) errors.push(`[main stderr] ${s.trim()}`)
})

const win = await app.firstWindow()
win.on('console', (m) => {
  if (m.type() === 'error') errors.push(`[console] ${m.text()}`)
})
win.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`))

await win.waitForLoadState('domcontentloaded')

let rootChildren = 0
try {
  await win.waitForFunction(
    () => (document.getElementById('root')?.childElementCount ?? 0) > 0,
    { timeout: 15000 },
  )
  rootChildren = await win.evaluate(() => document.getElementById('root').childElementCount)
} catch {
  // leave rootChildren at 0 — reported below
}

const title = await win.title()

// Real tRPC round-trip over the preload bridge: proves the v11 IPC handler
// resolves a procedure and the superjson serialization survives both ways.
// license.trialState is a no-input public query; superjson puts the plain value
// under `.json`, so we can read it without superjson in the page.
let trip
try {
  trip = await win.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const bridge = globalThis.electronTRPC
        if (!bridge) return reject(new Error('electronTRPC global missing'))
        const id = 987654
        bridge.onMessage((res) => {
          if (res && res.id === id) resolve(res)
        })
        bridge.sendMessage({ method: 'request', operation: { id, type: 'query', path: 'license.trialState', input: undefined } })
        setTimeout(() => reject(new Error('tRPC round-trip timed out')), 8000)
      }),
  )
} catch (e) {
  trip = { error: String(e) }
}

await app.close()

console.log(`title: ${JSON.stringify(title)}`)
console.log(`#root children: ${rootChildren}`)
console.log(`tRPC license.trialState ->`, JSON.stringify(trip))
console.log(`errors (${errors.length}):`)
for (const e of errors) console.log(`  - ${e}`)

if (rootChildren === 0) fail('renderer did not mount (#root is empty — white screen)')
if (errors.length > 0) fail('renderer/preload reported errors')
if (!trip || trip.error || !trip.result || !trip.result.data)
  fail(`tRPC round-trip did not return data: ${JSON.stringify(trip)}`)
console.log('SMOKE PASS')
process.exit(0)
