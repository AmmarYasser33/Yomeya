type Binding = { key: string; scope: 'sale' | 'global' }

export const KEYMAP: Record<string, Binding> = {
  payCash: { key: 'F2', scope: 'sale' },
  credit: { key: 'F3', scope: 'sale' },
  discount: { key: 'F4', scope: 'sale' },
  quickSale: { key: 'F5', scope: 'sale' },
  return: { key: 'F8', scope: 'sale' },
  closeDay: { key: 'F9', scope: 'global' },
  cancel: { key: 'Escape', scope: 'sale' },
}
