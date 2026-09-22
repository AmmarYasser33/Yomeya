// @vitest-environment jsdom
// tests/renderer/screens/activation/ActivationScreen.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

const activate = vi.fn().mockResolvedValue({ result: 'ok' })
const FULL_FP = 'a'.repeat(64)
const statusData = vi.hoisted(() => ({
  data: { activated: false, mode: 'trial', fingerprint: 'abcdef0123', expiresAt: null },
  refetch: vi.fn(),
}))
const trialData = vi.hoisted(() => ({
  data: { firstRunAt: 0, daysLeft: 12, clockRolledBack: false },
  refetch: vi.fn(),
}))
const statusInvalidate = vi.hoisted(() => vi.fn())
const trialInvalidate = vi.hoisted(() => vi.fn())
const openWhatsappSpy = vi.hoisted(() => vi.fn())
const importSpy = vi.hoisted(() => vi.fn())

vi.mock('../../../../src/renderer/lib/trpc', () => ({
  trpc: {
    useUtils: () => ({
      license: {
        status: { invalidate: statusInvalidate },
        trialState: { invalidate: trialInvalidate },
      },
    }),
    license: {
      status: { useQuery: () => statusData },
      trialState: { useQuery: () => trialData },
      deviceCode: { useQuery: () => ({ data: { code: 'ABCDEF-012345-6789AB' } }) },
      deviceQr: { useQuery: () => ({ data: { svg: '<svg>QR</svg>' } }) },
      importLicenseFile: { useMutation: () => ({ mutateAsync: importSpy }) },
      activate: {
        useMutation: (opts?: { onSuccess?: () => void }) => ({
          mutateAsync: async (v: unknown) => {
            const r = await activate(v)
            opts?.onSuccess?.()
            return r
          },
        }),
      },
    },
    system: {
      openWhatsapp: { useMutation: () => ({ mutate: openWhatsappSpy }) },
    },
  },
}))

import { ActivationScreen } from '../../../../src/renderer/screens/activation/ActivationScreen'
import { useLicenseStore } from '../../../../src/renderer/stores/license'

const writeText = vi.fn().mockResolvedValue(undefined)

beforeEach(() => {
  statusData.data = { activated: false, mode: 'trial', fingerprint: 'abcdef0123', expiresAt: null }
  trialData.data = { firstRunAt: 0, daysLeft: 12, clockRolledBack: false }
  statusData.refetch.mockClear()
  trialData.refetch.mockClear()
  statusInvalidate.mockClear()
  trialInvalidate.mockClear()
  openWhatsappSpy.mockClear()
  writeText.mockClear()
  importSpy.mockReset()
  importSpy.mockResolvedValue({ licenseFile: null })
  Object.assign(navigator, { clipboard: { writeText } })
})

it('shows the trial countdown and the activate CTA', () => {
  render(<ActivationScreen />)
  expect(screen.getByText('تجربتك لسه شغالة')).toBeTruthy()
  expect(screen.getByText('فعّل البرنامج')).toBeTruthy()
})

it('shows the device code and submits a pasted license', async () => {
  render(<ActivationScreen />)
  fireEvent.click(screen.getByText('فعّل البرنامج'))
  expect(screen.getByText('ABCDEF-012345-6789AB')).toBeTruthy()
  fireEvent.change(screen.getByPlaceholderText('الصق كود الرخصة'), { target: { value: '{"payload":{},"signatureB64":"x"}' } })
  fireEvent.click(screen.getByText('فعّل'))
  await waitFor(() => expect(activate).toHaveBeenCalledOnce())
})

it('copies the full 64-char fingerprint (not the short device code) and confirms', async () => {
  statusData.data = { ...statusData.data, fingerprint: FULL_FP }
  useLicenseStore.getState().showActivate()
  render(<ActivationScreen />)
  fireEvent.click(screen.getByText('انسخ رقم الجهاز'))
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(FULL_FP))
  expect(screen.getByText('اتنسخ')).toBeTruthy()
})

it('sends the device code over WhatsApp from the activate view', () => {
  useLicenseStore.getState().showActivate()
  render(<ActivationScreen />)
  fireEvent.click(screen.getByText('ابعت الكود على واتساب'))
  expect(openWhatsappSpy).toHaveBeenCalledOnce()
  const arg = openWhatsappSpy.mock.calls[0][0] as { text: string }
  expect(arg.text).toContain('ABCDEF-012345-6789AB')
})

it('clock-rollback recheck refetches the trial state (not just status)', () => {
  trialData.data = { ...trialData.data, clockRolledBack: true }
  render(<ActivationScreen />)
  expect(screen.getByRole('alertdialog')).toBeTruthy()
  fireEvent.click(screen.getByText('افحص تاني'))
  expect(trialData.refetch).toHaveBeenCalled()
})

it('a successful activation invalidates license status/trialState and leaves the activate view', async () => {
  useLicenseStore.getState().showActivate()
  render(<ActivationScreen />)
  fireEvent.change(screen.getByPlaceholderText('الصق كود الرخصة'), { target: { value: '{"payload":{},"signatureB64":"x"}' } })
  fireEvent.click(screen.getByText('فعّل'))
  await waitFor(() => expect(statusInvalidate).toHaveBeenCalled())
  expect(trialInvalidate).toHaveBeenCalled()
  expect(useLicenseStore.getState().view).toBe('trial')
})

it('renders the device QR as an inline data-uri image in the activate view', () => {
  useLicenseStore.getState().showActivate()
  render(<ActivationScreen />)
  const qr = screen.getByAltText('كود الجهاز')
  expect(qr.getAttribute('src')?.startsWith('data:image/svg+xml')).toBe(true)
})

it('imports a picked license file and activates it', async () => {
  activate.mockClear()
  importSpy.mockResolvedValue({ licenseFile: '{"payload":{},"signatureB64":"x"}' })
  useLicenseStore.getState().showActivate()
  render(<ActivationScreen />)
  fireEvent.click(screen.getByText('استورد ملف'))
  await waitFor(() => expect(activate).toHaveBeenCalledOnce())
  expect(activate).toHaveBeenCalledWith({ licenseFile: '{"payload":{},"signatureB64":"x"}' })
})

it('does nothing when the file import is cancelled', async () => {
  activate.mockClear()
  importSpy.mockResolvedValue({ licenseFile: null })
  useLicenseStore.getState().showActivate()
  render(<ActivationScreen />)
  fireEvent.click(screen.getByText('استورد ملف'))
  await waitFor(() => expect(importSpy).toHaveBeenCalled())
  expect(activate).not.toHaveBeenCalled()
})

it('shows a verify failure as an amber status callout, never a red alert', async () => {
  activate.mockClear()
  activate.mockRejectedValueOnce({ data: { app: { code: 'VALIDATION', messageKey: 'license.wrongDevice' } } })
  useLicenseStore.getState().showActivate()
  render(<ActivationScreen />)
  fireEvent.change(screen.getByPlaceholderText('الصق كود الرخصة'), { target: { value: '{"payload":{},"signatureB64":"x"}' } })
  fireEvent.click(screen.getByText('فعّل'))
  await waitFor(() => expect(screen.getByRole('status')).toBeTruthy())
  expect(screen.getByRole('status').textContent).toContain('الرخصة مربوطة بجهاز تاني — كلّمنا على واتساب')
  expect(screen.queryByRole('alert')).toBeNull()
})

import { LicensePanel } from '../../../../src/renderer/screens/settings/panels/LicensePanel'

it('during the trial, «فعّل البرنامج» reveals the licence field and activates what is pasted', async () => {
  activate.mockClear() // isolate this test's call count from the shared mock used above
  render(<LicensePanel />)
  // the import field is hidden until the owner asks to activate
  expect(screen.queryByLabelText('الصق كود الرخصة')).toBeNull()
  fireEvent.click(screen.getByText('فعّل البرنامج'))
  expect(screen.getByText('وصلتك الرخصة على واتساب؟ الصقها هنا أو استورد الملف')).toBeTruthy()
  fireEvent.change(screen.getByLabelText('الصق كود الرخصة'), { target: { value: '{"payload":{},"signatureB64":"x"}' } })
  fireEvent.click(screen.getByText('فعّل'))
  await waitFor(() => expect(activate).toHaveBeenCalledOnce()) // wired to trpc.license.activate, not a no-op
})

it('settings license activation invalidates license status/trialState (lifts read-only)', async () => {
  activate.mockClear()
  render(<LicensePanel />)
  fireEvent.click(screen.getByText('فعّل البرنامج'))
  fireEvent.change(screen.getByLabelText('الصق كود الرخصة'), { target: { value: '{"payload":{},"signatureB64":"x"}' } })
  fireEvent.click(screen.getByText('فعّل'))
  await waitFor(() => expect(statusInvalidate).toHaveBeenCalled())
  expect(trialInvalidate).toHaveBeenCalled()
})

it('settings panel copies the full 64-char fingerprint (not the short device code)', async () => {
  statusData.data = { ...statusData.data, fingerprint: FULL_FP }
  render(<LicensePanel />)
  fireEvent.click(screen.getByText('انسخ رقم الجهاز'))
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(FULL_FP))
  expect(screen.getByText('اتنسخ')).toBeTruthy()
})

it('never labels the licence import as a transfer — no such action exists', () => {
  // The old «نقل الترخيص لجهاز جديد» label was the only way to reach the licence field, and it
  // promised a deactivation the app has never had.
  const { unmount } = render(<LicensePanel />)
  expect(screen.queryByText('نقل الترخيص لجهاز جديد')).toBeNull()
  unmount()
  statusData.data = { ...statusData.data, activated: true, mode: 'licensed' }
  render(<LicensePanel />)
  expect(screen.queryByText('نقل الترخيص لجهاز جديد')).toBeNull()
})

it('once activated, the panel offers a replacement licence and no WhatsApp request', () => {
  statusData.data = { ...statusData.data, activated: true, mode: 'licensed' }
  render(<LicensePanel />)
  expect(screen.queryByText('فعّل البرنامج')).toBeNull()
  expect(screen.queryByText('ابعت الكود على واتساب')).toBeNull()
  fireEvent.click(screen.getByText('استورد رخصة جديدة'))
  expect(screen.getByText('وصلتك رخصة جديدة؟ استوردها هنا')).toBeTruthy()
})

it('during the trial, the panel sends the full fingerprint over WhatsApp', () => {
  // The tester used to copy the code and paste it into WhatsApp by hand; the licence is minted
  // against the full 64-character fingerprint, never the short on-screen code.
  statusData.data = { ...statusData.data, fingerprint: FULL_FP }
  render(<LicensePanel />)
  fireEvent.click(screen.getByText('ابعت الكود على واتساب'))
  expect(openWhatsappSpy).toHaveBeenCalledOnce()
  const arg = openWhatsappSpy.mock.calls[0][0] as { text: string }
  expect(arg.text).toContain(FULL_FP)
  expect(arg.text).toContain('ABCDEF-012345-6789AB')
})
