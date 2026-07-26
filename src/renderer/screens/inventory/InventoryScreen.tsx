import * as React from 'react'
import { useInventoryStore } from '../../stores/inventory'
import { t } from '../../i18n'
import {
  Badge,
  Button,
  EmptyState,
  MoneyAmount,
  SearchInput,
  Toast,
  VariantPicker,
} from '../../components'
import type { ItemRow, Variant } from '../../../main/routers/inventory'
import { makeTrpcClient } from '../../lib/trpc'
import { NewItemModal } from './NewItemModal'
import { NewModelModal } from './NewModelModal'
import { AdjustStockModal } from './AdjustStockModal'

// ---------------------------------------------------------------------------
// Pure helper — unit-tested in inventory.test.tsx
// ---------------------------------------------------------------------------

export function stockBadgeTone(qty: number, reorder: number): 'danger' | 'warn' | 'success' {
  if (qty <= 0) return 'danger'
  if (qty <= reorder) return 'warn'
  return 'success'
}

function stockBadgeLabel(qty: number, reorder: number): string {
  if (qty < 0) return t('inventory.negative')
  if (qty === 0) return t('inventory.out')
  if (qty <= reorder) return t('inventory.low')
  return t('inventory.inStock')
}

// ---------------------------------------------------------------------------
// Toast state helper
// ---------------------------------------------------------------------------

interface ToastState {
  tone: 'success' | 'warn' | 'danger' | 'info'
  title: string
  message?: string
}

// ---------------------------------------------------------------------------
// InventoryScreen
// ---------------------------------------------------------------------------

export function InventoryScreen(): React.JSX.Element {
  const { filter, setFilter } = useInventoryStore()

  const [items, setItems] = React.useState<ItemRow[]>([])
  const [expandedId, setExpandedId] = React.useState<number | null>(null)
  const [expandedVariants, setExpandedVariants] = React.useState<Variant[]>([])
  const [addingItem, setAddingItem] = React.useState(false)
  const [addingModel, setAddingModel] = React.useState(false)
  const [adjustTarget, setAdjustTarget] = React.useState<{ itemId?: number; variantId?: number } | null>(null)
  const [toast, setToast] = React.useState<ToastState | null>(null)

  const clientRef = React.useRef<ReturnType<typeof makeTrpcClient> | null>(null)
  if (clientRef.current === null) {
    try { clientRef.current = makeTrpcClient() } catch { /* no bridge in jsdom */ }
  }

  const flash = (msg: ToastState) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 3200)
  }

  // Load items
  React.useEffect(() => {
    const client = clientRef.current
    if (!client) return
    ;(async () => {
      try {
        const rows = await client.inventory.listItems.query({ filter })
        setItems(rows)
      } catch { /* bridge unavailable */ }
    })()
  }, [filter])

  // Expand model row to show variants
  async function handleExpand(item: ItemRow) {
    if (expandedId === item.id) {
      setExpandedId(null)
      setExpandedVariants([])
      return
    }
    const client = clientRef.current
    if (!client) return
    try {
      const vs = await client.inventory.listVariants.query({ itemId: item.id })
      setExpandedId(item.id)
      setExpandedVariants(vs)
    } catch { /* bridge unavailable */ }
  }

  // Build variant picker props from variant list
  function buildVariantPickerProps(vs: Variant[]) {
    const sizesSet = new Set<string>()
    const colorsSet = new Set<string>()
    vs.forEach((v) => {
      if (v.size) sizesSet.add(v.size)
      if (v.color) colorsSet.add(v.color)
    })
    const sizes = Array.from(sizesSet)
    const colors = Array.from(colorsSet).map((name) => ({ name }))
    const stock: Record<string, number> = {}
    vs.forEach((v) => {
      if (v.size && v.color) stock[`${v.size}|${v.color}`] = v.qty
    })
    const lowAt = vs[0]?.reorderLevel ?? 2
    return { sizes, colors, stock, lowAt: typeof lowAt === 'number' ? lowAt : 2 }
  }

  const lowCount = items.filter((it) => stockBadgeTone(it.qty, it.reorderLevel) !== 'success').length

  return (
    <div
      dir="rtl"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        padding: 24,
        gap: 16,
        boxSizing: 'border-box',
      }}
    >
      {/* Title (h2 — the single page h1 is the TopBar question) */}
      <h2
        style={{
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-2xl)',
          fontWeight: 'var(--weight-bold)',
          color: 'var(--text-strong)',
          margin: 0,
        }}
      >
        {t('inventory.title')}
      </h2>

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <SearchInput
          label={t('inventory.searchPlaceholder')}
          placeholder={t('inventory.searchPlaceholder')}
          value={filter}
          onQueryChange={setFilter}
          style={{ flex: 1 }}
        />
        <Badge tone={lowCount > 0 ? 'warn' : 'success'} style={{ height: 34, display: 'inline-flex', alignItems: 'center' }}>
          {lowCount > 0 ? `${lowCount} ${t('inventory.low')}` : t('inventory.inStock')}
        </Badge>
        <Button variant="primary" size="md" onClick={() => setAddingItem(true)}>
          {t('inventory.newItem')}
        </Button>
        <Button variant="secondary" size="md" onClick={() => setAddingModel(true)}>
          {t('inventory.newModel')}
        </Button>
      </div>

      {/* Table */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          background: 'var(--surface-card)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-md)',
        }}
      >
        {items.length === 0 ? (
          <div
            style={{
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <EmptyState title={t('inventory.empty')} message={t('inventory.emptyCta')} />
          </div>
        ) : (
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontFamily: 'var(--font-ui)',
            }}
          >
            <thead>
              <tr style={{ background: 'var(--surface-sunken)' }}>
                {[
                  { label: t('inventory.colName'), width: '1.6fr' },
                  { label: t('inventory.colQty'), width: '110px' },
                  { label: t('inventory.colCost'), width: '130px' },
                  { label: t('inventory.colPrice'), width: '130px' },
                  { label: t('inventory.colReorder'), width: '110px' },
                  { label: t('inventory.colStatus'), width: '200px' },
                  { label: '', width: '90px' },
                ].map((col, i) => (
                  <th
                    key={i}
                    style={{
                      padding: '10px 14px',
                      textAlign: i === 0 ? 'start' : 'center',
                      fontSize: 'var(--text-sm)',
                      fontWeight: 'var(--weight-bold)',
                      color: 'var(--text-muted)',
                      borderBottom: '1px solid var(--border-subtle)',
                    }}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const tone = stockBadgeTone(item.qty, item.reorderLevel)
                const label = stockBadgeLabel(item.qty, item.reorderLevel)
                const isExpanded = expandedId === item.id
                return (
                  <React.Fragment key={item.id}>
                    <tr
                      style={{
                        borderBottom: '1px solid var(--border-subtle)',
                        background: isExpanded ? 'var(--surface-raised)' : undefined,
                      }}
                    >
                      {/* Name */}
                      <td style={{ padding: '12px 14px' }}>
                        <span
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            fontWeight: 600,
                            color: 'var(--text-strong)',
                          }}
                        >
                          {item.type === 'model' && (
                            <button
                              onClick={() => handleExpand(item)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                border: '1px solid var(--brand)',
                                background: 'var(--brand-wash)',
                                color: 'var(--brand)',
                                borderRadius: 'var(--radius-sm)',
                                padding: '4px 10px',
                                cursor: 'pointer',
                                fontFamily: 'var(--font-ui)',
                                fontSize: 'var(--text-xs)',
                                fontWeight: 700,
                              }}
                            >
                              {t('inventory.model')}
                            </button>
                          )}
                          {item.name}
                        </span>
                      </td>

                      {/* Qty */}
                      <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                        <span
                          style={{
                            fontFamily: 'var(--font-number)',
                            fontVariantNumeric: 'tabular-nums lining-nums',
                            fontSize: 'var(--text-md)',
                            fontWeight: 700,
                            color:
                              item.qty < 0
                                ? 'var(--money-out)'
                                : item.qty === 0
                                  ? 'var(--money-out)'
                                  : 'var(--text-strong)',
                          }}
                        >
                          {item.qty}
                        </span>
                      </td>

                      {/* Cost */}
                      <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                        <MoneyAmount value={item.costAvg} size="sm" weight={500} tone="muted" />
                      </td>

                      {/* Price */}
                      <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                        <MoneyAmount value={item.price} size="sm" weight={700} />
                      </td>

                      {/* Reorder level */}
                      <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                        <span
                          style={{
                            fontFamily: 'var(--font-number)',
                            fontVariantNumeric: 'tabular-nums lining-nums',
                            fontSize: 'var(--text-sm)',
                            color: 'var(--text-subtle)',
                          }}
                        >
                          {item.reorderLevel}
                        </span>
                      </td>

                      {/* Status badge */}
                      <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                        <Badge tone={tone}>{label}</Badge>
                      </td>

                      {/* Adjust action */}
                      <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setAdjustTarget({ itemId: item.id })}
                        >
                          {t('inventory.adjust')}
                        </Button>
                      </td>
                    </tr>

                    {/* Expanded model row */}
                    {isExpanded && (
                      <tr>
                        <td colSpan={7} style={{ padding: 0 }}>
                          <div
                            style={{
                              margin: '8px 14px 14px',
                              padding: '16px 18px',
                              background: 'var(--surface-raised)',
                              border: '1px dashed var(--border-default)',
                              borderRadius: 'var(--radius-md)',
                            }}
                          >
                            <div
                              style={{
                                fontFamily: 'var(--font-ui)',
                                fontSize: 'var(--text-sm)',
                                fontWeight: 700,
                                color: 'var(--text-muted)',
                                marginBottom: 12,
                              }}
                            >
                              {item.name} — {t('inventory.modelExpand')}
                            </div>
                            <VariantPicker
                              {...buildVariantPickerProps(expandedVariants)}
                              onPick={(size, color) => {
                                const v = expandedVariants.find(
                                  (vv) => vv.size === size && vv.color === color,
                                )
                                if (v) setAdjustTarget({ variantId: v.id })
                              }}
                            />
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <NewItemModal
        open={addingItem}
        onClose={() => setAddingItem(false)}
        onDone={() => {
          setAddingItem(false)
          flash({ tone: 'success', title: t('inventory.form.saved') })
          // Re-fetch items
          const client = clientRef.current
          if (!client) return
          ;(async () => {
            try {
              const rows = await client.inventory.listItems.query({ filter })
              setItems(rows)
            } catch { /* bridge unavailable */ }
          })()
        }}
      />

      <NewModelModal
        open={addingModel}
        onClose={() => setAddingModel(false)}
        onDone={() => {
          setAddingModel(false)
          flash({ tone: 'success', title: t('inventory.savedModel') })
          // Re-fetch items
          const client = clientRef.current
          if (!client) return
          ;(async () => {
            try {
              const rows = await client.inventory.listItems.query({ filter })
              setItems(rows)
            } catch { /* bridge unavailable */ }
          })()
        }}
      />

      {adjustTarget && (
        <AdjustStockModal
          open
          itemId={adjustTarget.itemId}
          variantId={adjustTarget.variantId}
          onClose={() => setAdjustTarget(null)}
          onDone={() => {
            setAdjustTarget(null)
            flash({ tone: 'success', title: t('inventory.adjustDone') })
            // Re-fetch items
            const client = clientRef.current
            if (!client) return
            ;(async () => {
              try {
                const rows = await client.inventory.listItems.query({ filter })
                setItems(rows)
                if (expandedId) {
                  const vs = await client.inventory.listVariants.query({ itemId: expandedId })
                  setExpandedVariants(vs)
                }
              } catch { /* bridge unavailable */ }
            })()
          }}
        />
      )}

      {toast && (
        <div style={{ position: 'fixed', insetInlineStart: 24, bottom: 24, zIndex: 60 }}>
          <Toast
            tone={toast.tone}
            title={toast.title}
            message={toast.message}
            onClose={() => setToast(null)}
          />
        </div>
      )}
    </div>
  )
}
