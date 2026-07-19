// @vitest-environment jsdom
// Editable line price: tap the price cell to edit it inline (Enter commits, Escape cancels without
// committing), plus the advisory below-cost warning that lights up when a line's price undercuts its
// cost. Escape's cart-safety (stopImmediatePropagation so the global cancel-sale never fires) is
// covered at the SaleScreen/e2e level — here we only assert no-commit + the editor closing.
import { render, screen, fireEvent } from '@testing-library/react'
import { it, expect, vi } from 'vitest'
import { InvoiceTable } from '../../../../src/renderer/components/pos/InvoiceTable'
import { t } from '../../../../src/renderer/i18n'

it('clicking the price cell opens an editor; Enter commits the parsed money value', () => {
  const onPriceChange = vi.fn()
  render(
    <InvoiceTable
      rows={[{ name: 'شاي', qty: 1, price: 4000, costAvg: 3300 }]}
      onPriceChange={onPriceChange}
      onQtyChange={() => {}}
    />,
  )
  fireEvent.click(screen.getByLabelText(t('components.invoiceTable.price')))
  const input = screen.getByRole('textbox')
  fireEvent.change(input, { target: { value: '25' } })
  fireEvent.keyDown(input, { key: 'Enter' })
  expect(onPriceChange).toHaveBeenCalledWith(0, 2500)
})

it('Escape cancels the edit without committing, closing the editor', () => {
  const onPriceChange = vi.fn()
  render(
    <InvoiceTable
      rows={[{ name: 'شاي', qty: 1, price: 4000, costAvg: 3300 }]}
      onPriceChange={onPriceChange}
      onQtyChange={() => {}}
    />,
  )
  fireEvent.click(screen.getByLabelText(t('components.invoiceTable.price')))
  const input = screen.getByRole('textbox')
  fireEvent.change(input, { target: { value: '25' } })
  fireEvent.keyDown(input, { key: 'Escape' })
  expect(onPriceChange).not.toHaveBeenCalled()
  expect(screen.queryByRole('textbox')).toBeNull()
})

it('shows the below-cost warning only when price < costAvg', () => {
  const { rerender } = render(
    <InvoiceTable rows={[{ name: 'شاي', qty: 1, price: 4000, costAvg: 5000 }]} onQtyChange={() => {}} />,
  )
  expect(screen.getByText(t('pos.belowCost'))).toBeTruthy()

  rerender(
    <InvoiceTable rows={[{ name: 'شاي', qty: 1, price: 4000, costAvg: 3000 }]} onQtyChange={() => {}} />,
  )
  expect(screen.queryByText(t('pos.belowCost'))).toBeNull()

  rerender(
    <InvoiceTable rows={[{ name: 'شاي', qty: 1, price: 4000 }]} onQtyChange={() => {}} />,
  )
  expect(screen.queryByText(t('pos.belowCost'))).toBeNull()
})
