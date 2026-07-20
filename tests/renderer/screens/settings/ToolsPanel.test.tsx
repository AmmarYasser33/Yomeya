// @vitest-environment jsdom
// tests/renderer/screens/settings/ToolsPanel.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi, beforeEach } from 'vitest'

const listItemsQuery = vi.fn()
const generateStickersMutate = vi.fn()
const printGuideQuery = vi.fn()
const collectLogsQuery = vi.fn()
const openWhatsappMutate = vi.fn()
const printHtmlSpy = vi.hoisted(() => vi.fn())
const writeText = vi.fn().mockResolvedValue(undefined)

vi.mock('../../../../src/renderer/lib/trpc', () => ({
  makeTrpcClient: () => ({
    inventory: { listItems: { query: listItemsQuery } },
    onboarding: {
      generateStickers: { mutate: generateStickersMutate },
      printGuide: { query: printGuideQuery },
      collectLogs: { query: collectLogsQuery },
    },
    system: { openWhatsapp: { mutate: openWhatsappMutate } },
  }),
}))

vi.mock('../../../../src/renderer/lib/printHtml', () => ({ printHtml: printHtmlSpy }))

import { ToolsPanel } from '../../../../src/renderer/screens/settings/panels/ToolsPanel'

beforeEach(() => {
  listItemsQuery.mockReset()
  generateStickersMutate.mockReset()
  printGuideQuery.mockReset()
  collectLogsQuery.mockReset()
  openWhatsappMutate.mockReset().mockResolvedValue(undefined)
  printHtmlSpy.mockClear()
  writeText.mockClear()
  Object.assign(navigator, { clipboard: { writeText } })
})

it('prints barcode stickers only for items that carry a barcode', async () => {
  listItemsQuery.mockResolvedValue([
    { name: 'A', barcode: '111' },
    { name: 'B', barcode: null },
  ])
  generateStickersMutate.mockResolvedValue({ svg: '<svg id="sheet"/>' })
  render(<ToolsPanel />)
  fireEvent.click(screen.getByText('طباعة ستيكرات الباركود'))
  await waitFor(() => expect(generateStickersMutate).toHaveBeenCalledOnce())
  expect(generateStickersMutate).toHaveBeenCalledWith({ specs: [{ label: 'A', code: '111' }] })
  await waitFor(() => expect(printHtmlSpy).toHaveBeenCalledOnce())
  expect(printHtmlSpy.mock.calls[0][0]).toContain('<svg id="sheet"/>')
})

it('shows an info toast instead of printing when no item has a barcode', async () => {
  listItemsQuery.mockResolvedValue([{ name: 'B', barcode: null }])
  render(<ToolsPanel />)
  fireEvent.click(screen.getByText('طباعة ستيكرات الباركود'))
  await waitFor(() => expect(screen.getByText('مفيش أصناف ليها باركود لطباعة ستيكرات')).toBeTruthy())
  expect(generateStickersMutate).not.toHaveBeenCalled()
  expect(printHtmlSpy).not.toHaveBeenCalled()
})

it('prints the quick guide', async () => {
  printGuideQuery.mockResolvedValue({ html: '<html>guide</html>' })
  render(<ToolsPanel />)
  fireEvent.click(screen.getByText('اطبع الدليل'))
  await waitFor(() => expect(printHtmlSpy).toHaveBeenCalledWith('<html>guide</html>'))
})

it('copies the combined logs to the clipboard and opens WhatsApp with a short prefill', async () => {
  collectLogsQuery.mockResolvedValue({ combined: 'LOGDATA', version: '1.2.3' })
  render(<ToolsPanel />)
  fireEvent.click(screen.getByText('ابعت اللوجز واتساب'))
  await waitFor(() => expect(writeText).toHaveBeenCalledWith('LOGDATA'))
  expect(openWhatsappMutate).toHaveBeenCalledOnce()
  const arg = openWhatsappMutate.mock.calls[0][0] as { text: string }
  expect(arg.text).toContain('1.2.3')
  await waitFor(() => expect(screen.getByText('اللوجز اتنسخت — الصقها في واتساب')).toBeTruthy())
})
