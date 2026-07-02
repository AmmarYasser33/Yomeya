// @vitest-environment jsdom
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

const check = vi.fn().mockResolvedValue({ state: 'available', version: '2.0.0' })
vi.mock('../../../../src/renderer/lib/trpc', () => ({
  trpc: {
    updater: {
      status: { useQuery: () => ({ data: { state: 'idle' } }) },
      check: { useMutation: () => ({ mutateAsync: check }) },
    },
  },
}))

import { UpdatePanel } from '../../../../src/renderer/screens/settings/panels/UpdatePanel'

it('renders the update panel and checks for updates on click', async () => {
  render(<UpdatePanel />)
  expect(screen.getByText('التحديثات')).toBeTruthy()
  fireEvent.click(screen.getByText('افحص التحديثات'))
  await waitFor(() => expect(check).toHaveBeenCalledOnce())
})
