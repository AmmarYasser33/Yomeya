// @vitest-environment jsdom
// tests/renderer/screens/inventory/NewModelModal.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { it, expect, vi } from 'vitest'

const createModelSpy = vi.hoisted(() => vi.fn().mockResolvedValue({ id: 1, variantCount: 4 }))

vi.mock('../../../../src/renderer/lib/trpc', () => ({
  makeTrpcClient: () => ({ inventory: { createModel: { mutate: createModelSpy } } }),
}))

import { NewModelModal, splitTokens } from '../../../../src/renderer/screens/inventory/NewModelModal'

it('splitTokens trims, de-dupes, and accepts both the Latin and Arabic comma', () => {
  expect(splitTokens('S, M ,L')).toEqual(['S', 'M', 'L'])
  expect(splitTokens('أحمر،أزرق')).toEqual(['أحمر', 'أزرق'])
  expect(splitTokens('S,S,M')).toEqual(['S', 'M'])
  expect(splitTokens(' , , ')).toEqual([])
})

it('sends only sizes/colors plus the one touched override cell (no renderer-side expansion), then calls onDone', async () => {
  const onDone = vi.fn()
  render(<NewModelModal open onClose={() => {}} onDone={onDone} />)

  fireEvent.change(screen.getByLabelText('اسم الصنف'), { target: { value: 'قميص' } })
  fireEvent.change(screen.getByLabelText('سعر البيع'), { target: { value: '40' } })
  fireEvent.change(screen.getByLabelText('المقاسات'), { target: { value: 'S,M' } })
  fireEvent.change(screen.getByLabelText('الألوان'), { target: { value: 'أحمر,أخضر' } })

  fireEvent.click(screen.getByText('التالي'))

  // Only the "M / أخضر" cell gets a price override — every other cell stays untouched.
  fireEvent.change(screen.getByLabelText('M أخضر سعر مختلف (اختياري)'), { target: { value: '35' } })

  fireEvent.click(screen.getByText('سجّل الموديل'))

  await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1))

  expect(createModelSpy).toHaveBeenCalledTimes(1)
  expect(createModelSpy).toHaveBeenCalledWith({
    name: 'قميص',
    unit: 'قطعة',
    price: 4000,
    sizes: ['S', 'M'],
    colors: ['أحمر', 'أخضر'],
    reorderLevel: undefined,
    overrides: [{ size: 'M', color: 'أخضر', priceOverride: 3500, barcode: undefined }],
  })
})

it('the next button stays disabled until sizes are provided (name/price/colors already valid)', () => {
  render(<NewModelModal open onClose={() => {}} onDone={() => {}} />)

  fireEvent.change(screen.getByLabelText('اسم الصنف'), { target: { value: 'قميص' } })
  fireEvent.change(screen.getByLabelText('سعر البيع'), { target: { value: '40' } })
  fireEvent.change(screen.getByLabelText('الألوان'), { target: { value: 'أحمر' } })

  const next = screen.getByText('التالي').closest('button') as HTMLButtonElement
  expect(next.disabled).toBe(true) // sizes still empty

  fireEvent.change(screen.getByLabelText('المقاسات'), { target: { value: 'S' } })
  expect(next.disabled).toBe(false)
})
