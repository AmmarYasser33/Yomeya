// @vitest-environment jsdom
import { render, screen, fireEvent } from '@testing-library/react'
import { it, expect, vi } from 'vitest'
import { InvoiceTable } from '../../../src/renderer/components/pos/InvoiceTable'
import { t } from '../../../src/renderer/i18n'

const INC = t('components.invoiceTable.increase')
const DEC = t('components.invoiceTable.decrease')

it('renders a per-row qty stepper and reports the index + delta when onQtyChange is given', () => {
  const onQtyChange = vi.fn()
  render(
    <InvoiceTable
      rows={[
        { name: 'شاي', qty: 2, price: 4000 },
        { name: 'رز', qty: 1, price: 13500 },
      ]}
      onQtyChange={onQtyChange}
    />,
  )
  const inc = screen.getAllByRole('button', { name: INC })
  const dec = screen.getAllByRole('button', { name: DEC })
  expect(inc).toHaveLength(2)
  expect(dec).toHaveLength(2)
  fireEvent.click(inc[0])
  expect(onQtyChange).toHaveBeenCalledWith(0, 1)
  fireEvent.click(dec[1])
  expect(onQtyChange).toHaveBeenCalledWith(1, -1)
})

it('is display-only (no stepper) when onQtyChange is not provided', () => {
  render(<InvoiceTable rows={[{ name: 'شاي', qty: 2, price: 4000 }]} />)
  expect(screen.queryByRole('button', { name: INC })).toBeNull()
})
