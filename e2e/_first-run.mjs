// Shared e2e helper: get past the first-run onboarding gate.
// Every e2e launches the built app against a FRESH user-data-dir, so `onboarding_done` is unset and
// the Shell mounts the FirstRunWizard full-screen ahead of the normal shell. UI-driving e2e must
// complete it first to reach the sidebar/routes. We fill only the required shop-name step (no opening
// drawer, no items) so this never seeds data that would skew a test's own assertions, then finish —
// which calls the real `settings.setShop` + `onboarding.completeFirstRun`, flipping the gate off.
// No-op if the wizard isn't showing (e.g. a pre-onboarded DB).
export async function passFirstRun(win) {
  const wizard = win.getByRole('dialog', { name: 'أهلًا بيك في يومية — 4 خطوات وتبدأ' })
  if ((await wizard.count()) === 0) return
  await win.getByLabel('اسم المحل').fill('محل الاختبار')
  await win.getByRole('button', { name: 'التالي' }).click() // shop → drawer
  await win.getByRole('button', { name: 'التالي' }).click() // drawer → items
  await win.getByRole('button', { name: 'التالي' }).click() // items → printer
  await win.getByRole('button', { name: 'ابدأ الشغل' }).click() // finish → completeFirstRun → onDone
  await wizard.waitFor({ state: 'detached', timeout: 15000 })
}
