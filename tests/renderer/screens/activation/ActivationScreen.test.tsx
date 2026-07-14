// @vitest-environment jsdom
// tests/renderer/screens/activation/ActivationScreen.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

const activate = vi.fn().mockResolvedValue({ result: 'ok' })
const statusData = vi.hoisted(() => ({
  data: { activated: false, mode: 'trial', fingerprint: 'abcdef0123', expiresAt: null },
  refetch: vi.fn(),
}))
const trialData = vi.hoisted(() => ({
  data: { firstRunAt: 0, daysLeft: 12, clockRolledBack: false },
  refetch: vi.fn(),
}))

vi.mock('../../../../src/renderer/lib/trpc', () => ({
  trpc: {
    license: {
      status: { useQuery: () => statusData },
      trialState: { useQuery: () => trialData },
      deviceCode: { useQuery: () => ({ data: { code: 'ABCDEF-012345-6789AB' } }) },
      activate: { useMutation: () => ({ mutateAsync: activate }) },
    },
  },
}))

import { ActivationScreen } from '../../../../src/renderer/screens/activation/ActivationScreen'

beforeEach(() => {
  statusData.data = { activated: false, mode: 'trial', fingerprint: 'abcdef0123', expiresAt: null }
  trialData.data = { firstRunAt: 0, daysLeft: 12, clockRolledBack: false }
  statusData.refetch.mockClear()
  trialData.refetch.mockClear()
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

it('clock-rollback recheck refetches the trial state (not just status)', () => {
  trialData.data = { ...trialData.data, clockRolledBack: true }
  render(<ActivationScreen />)
  expect(screen.getByRole('alertdialog')).toBeTruthy()
  fireEvent.click(screen.getByText('افحص تاني'))
  expect(trialData.refetch).toHaveBeenCalled()
})

import { LicensePanel } from '../../../../src/renderer/screens/settings/panels/LicensePanel'

it('reveals the reissued-license import field on transfer and activates the imported file', async () => {
  activate.mockClear() // isolate this test's call count from the shared mock used above
  render(<LicensePanel />)
  // the import field is hidden until the transfer action is invoked
  expect(screen.queryByPlaceholderText('الصق كود الرخصة')).toBeNull()
  fireEvent.click(screen.getByText('نقل الترخيص لجهاز جديد'))
  expect(screen.getByText('وصلتك رخصة جديدة؟ استوردها هنا')).toBeTruthy()
  fireEvent.change(screen.getByPlaceholderText('الصق كود الرخصة'), { target: { value: '{"payload":{},"signatureB64":"x"}' } })
  fireEvent.click(screen.getByText('فعّل'))
  await waitFor(() => expect(activate).toHaveBeenCalledOnce()) // wired to trpc.license.activate, not a no-op
})
