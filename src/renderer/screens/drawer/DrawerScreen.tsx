import * as React from 'react'
import { StatCard, MoneyAmount, Button, EmptyState, Toast } from '../../components'
import { formatDateTime, t, type TKey } from '../../i18n'
import { makeTrpcClient } from '../../lib/trpc'
import { useCashStore } from '../../stores/cash'
import type { Movement } from '../../../main/routers/cash'
import { DepositModal } from './DepositModal'
import { OwnerDrawModal } from './OwnerDrawModal'
import { ReverseModal } from './ReverseModal'

// Outflow types — same set as cash-core, duplicated here so the renderer
// can derive display direction without importing Main-process code.
const OUTFLOW_TYPES = new Set([
  'purchase_cash', 'supplier_payment', 'expense', 'owner_draw', 'return_refund',
])

// Every movement type carries its own localized label — the row identity, not a fallback. The
// Record<Movement['type'], …> is exhaustive at compile time: a new movement type won't type-check
// until it gets a label here.
const MOVEMENT_LABEL: Record<Movement['type'], TKey> = {
  sale_cash: 'cash.types.sale_cash',
  customer_payment: 'cash.types.customer_payment',
  opening_deposit: 'cash.types.opening_deposit',
  purchase_cash: 'cash.types.purchase_cash',
  supplier_payment: 'cash.types.supplier_payment',
  expense: 'cash.types.expense',
  owner_draw: 'cash.types.owner_draw',
  return_refund: 'cash.types.return_refund',
  close_adjustment: 'cash.types.close_adjustment',
}

interface ToastState {
  tone: 'success' | 'info' | 'warn' | 'danger'
  title: string
  message?: string
}

export function DrawerScreen(): React.JSX.Element {
  const [movements, setMovements] = React.useState<Movement[]>([])
  const [showDeposit, setShowDeposit] = React.useState(false)
  const [showDraw, setShowDraw] = React.useState(false)
  const [reverseId, setReverseId] = React.useState<number | null>(null)
  const [toast, setToast] = React.useState<ToastState | null>(null)

  const clientRef = React.useRef<ReturnType<typeof makeTrpcClient> | null>(null)
  if (clientRef.current === null) {
    try { clientRef.current = makeTrpcClient() } catch { /* no bridge in jsdom */ }
  }

  function flash(state: ToastState) {
    setToast(state)
    window.setTimeout(() => setToast(null), 3000)
  }

  async function loadMovements() {
    const client = clientRef.current
    if (!client) return
    try {
      const rows = await client.cash.listMovements.query({})
      setMovements(rows)
      // also sync drawer balance
      const bal = await client.cash.drawerBalance.query()
      useCashStore.getState().setDrawerBalance(bal.piastres)
    } catch { /* IPC unavailable in test */ }
  }

  React.useEffect(() => {
    loadMovements()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Compute summary stats from movements
  const balance = movements.length > 0 ? movements[movements.length - 1].runningBalance : 0
  let todayIn = 0
  let todayOut = 0
  for (const m of movements) {
    if (OUTFLOW_TYPES.has(m.type)) {
      todayOut += Math.abs(m.amount)
    } else if (m.type !== 'close_adjustment') {
      todayIn += m.amount
    } else {
      // close_adjustment: use signed direction
      if (m.amount > 0) todayIn += m.amount
      else todayOut += Math.abs(m.amount)
    }
  }

  return (
    <div
      dir="rtl"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        padding: 24,
        height: '100%',
        boxSizing: 'border-box',
      }}
    >
      {/* Header + stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 14, alignItems: 'stretch' }}>
        <StatCard label={t('cash.balance')} value={balance} money tone="in" />
        <StatCard label={t('cash.todayIn')} value={todayIn} money tone="in" />
        <StatCard label={t('cash.todayOut')} value={todayOut} money tone="neutral" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
          <Button variant="secondary" size="md" onClick={() => setShowDeposit(true)}>
            {t('cash.deposit')}
          </Button>
          <Button variant="secondary" size="md" onClick={() => setShowDraw(true)}>
            {t('cash.ownerDraw')}
          </Button>
        </div>
      </div>

      {/* Movement ledger */}
      <div style={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--surface-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
      }}>
        <div style={{
          padding: '14px 20px',
          borderBottom: '1px solid var(--border-subtle)',
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-sm)',
          fontWeight: 'var(--weight-bold)',
          color: 'var(--text-muted)',
        }}>
          {t('cash.movementSheet')}
        </div>

        {movements.length === 0 ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <EmptyState title={t('cash.empty')} />
          </div>
        ) : (
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {/* Table header */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '140px 1fr 150px 150px 170px 80px',
              gap: 0,
              padding: '10px 20px',
              background: 'var(--surface-sunken)',
              borderBottom: '1px solid var(--border-subtle)',
            }}>
              {[t('cash.colTime'), t('cash.colWhat'), t('cash.colIn'), t('cash.colOut'), t('cash.colBalance'), ''].map((h, i) => (
                <span key={i} style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-xs)', fontWeight: 'var(--weight-semibold)', color: 'var(--text-muted)', textAlign: i >= 2 ? 'center' : 'start' }}>
                  {h}
                </span>
              ))}
            </div>

            {/* Rows — newest first */}
            {[...movements].reverse().map((m) => {
              const isOut = OUTFLOW_TYPES.has(m.type)
              const displayAmt = Math.abs(m.amount)

              return (
                <div
                  key={m.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '140px 1fr 150px 150px 170px 80px',
                    gap: 0,
                    padding: '13px 20px',
                    borderBottom: '1px solid var(--border-subtle)',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontFamily: 'var(--font-number)', fontSize: 'var(--text-sm)', color: 'var(--text-subtle)' }}>
                    {formatDateTime(m.createdAt)}
                  </span>
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 2, overflow: 'hidden' }}>
                    <span style={{
                      fontFamily: 'var(--font-ui)',
                      fontSize: 'var(--text-sm)',
                      fontWeight: 'var(--weight-medium)',
                      color: 'var(--text-body)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}>
                      {t(MOVEMENT_LABEL[m.type])}
                    </span>
                    {m.note && (
                      <span style={{
                        fontFamily: 'var(--font-ui)',
                        fontSize: 'var(--text-xs)',
                        color: 'var(--text-subtle)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                        {m.note}
                      </span>
                    )}
                  </span>
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    {!isOut ? (
                      <MoneyAmount value={displayAmt} tone="in" size="sm" showSign />
                    ) : (
                      <span style={{ color: 'var(--text-disabled)' }}>—</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    {isOut ? (
                      <MoneyAmount value={-displayAmt} tone="out" size="sm" showSign />
                    ) : (
                      <span style={{ color: 'var(--text-disabled)' }}>—</span>
                    )}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <MoneyAmount value={m.runningBalance} size="sm" weight={700} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    {m.dayCloseId === null && m.reversesMovementId === null && (
                      <button
                        onClick={() => setReverseId(m.id)}
                        style={{
                          fontFamily: 'var(--font-ui)',
                          fontSize: 'var(--text-xs)',
                          color: 'var(--text-subtle)',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          padding: '4px 8px',
                          borderRadius: 'var(--radius-sm)',
                        }}
                      >
                        {t('cash.reverse')}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <DepositModal
        open={showDeposit}
        onClose={() => setShowDeposit(false)}
        onDone={() => {
          setShowDeposit(false)
          flash({ tone: 'success', title: t('cash.moveSaved'), message: t('cash.moveSavedMsg') })
          loadMovements()
        }}
      />

      <OwnerDrawModal
        open={showDraw}
        onClose={() => setShowDraw(false)}
        onDone={() => {
          setShowDraw(false)
          flash({ tone: 'info', title: t('cash.moveSaved'), message: t('cash.drawSavedMsg') })
          loadMovements()
        }}
      />

      <ReverseModal
        open={reverseId !== null}
        movementId={reverseId}
        onClose={() => setReverseId(null)}
        onDone={() => {
          setReverseId(null)
          flash({ tone: 'success', title: t('cash.moveSaved') })
          loadMovements()
        }}
      />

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
