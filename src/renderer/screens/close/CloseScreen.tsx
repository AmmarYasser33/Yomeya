import * as React from 'react'
import { StatCard, MoneyAmount, Button, Input, HeroAmountField, Badge, BackupPill } from '../../components'
import { parseMoney, t, formatDateTime, type TKey } from '../../i18n'
import { KEYMAP } from '../../../main/lib/keymap'
import { makeTrpcClient } from '../../lib/trpc'
import { invalidateMoney, invalidateBackup } from '../../lib/queryClient'
import type { DayClose, SessionSummary, CloseBackupResult } from '../../../main/routers/close'

// ---------------------------------------------------------------------------
// Pure helper — unit-tested in close.test.tsx
// ---------------------------------------------------------------------------

/** Maps a drawer diff (counted − expected) to a semantic tone. */
export function diffTone(diff: number): 'in' | 'out' | 'warn' {
  if (diff === 0) return 'in'   // مطابق — green
  if (diff < 0) return 'out'    // عجز — red
  return 'warn'                 // زيادة — amber (surplus is amber by design)
}

const NO_BACKUP: CloseBackupResult = { ok: false, at: null, usb: null }

/** The close's own backup outcome as the pill shows it: a copy that happened is calm and stamped
 *  with the moment it was taken; one that did not is the same nudge the top bar carries. */
export function backupPillProps(backup: CloseBackupResult): { status: 'ok' | 'stale'; time: string | undefined } {
  return backup.ok && backup.at !== null
    ? { status: 'ok', time: formatDateTime(backup.at) }
    : { status: 'stale', time: undefined }
}

/** The line under the pill when the close's copy stayed on this PC. A copy on the same disk as the
 *  books is lost with it, so the owner is told — as a nudge, since the books themselves are safe. */
export function usbNudgeKey(backup: CloseBackupResult): TKey | null {
  if (!backup.ok) return null
  if (backup.usb === 'absent') return 'close.usbAbsent'
  if (backup.usb === 'failed') return 'close.usbFailed'
  return null
}

/** "آخر تقفيلة: <time>" for the last close, or null when there is none yet. */
export function lastCheckpointText(close: DayClose | null): string | null {
  return close ? `${t('close.lastCheckpoint')} ${formatDateTime(close.createdAt)}` : null
}

// ---------------------------------------------------------------------------
// CloseScreen
// ---------------------------------------------------------------------------

type Step = 0 | 1 | 2

interface ExpectedData {
  opening: number
  expected: number
  breakdown: { in: number; out: number }
}

export function CloseScreen(): React.JSX.Element {
  const [step, setStep] = React.useState<Step>(0)
  const [expectedData, setExpectedData] = React.useState<ExpectedData | null>(null)
  const [countedRaw, setCountedRaw] = React.useState('')
  const [reason, setReason] = React.useState('')
  const [lastClose, setLastClose] = React.useState<DayClose | null>(null)
  const [summary, setSummary] = React.useState<SessionSummary | null>(null)
  const [backup, setBackup] = React.useState<CloseBackupResult>(NO_BACKUP)
  const [busy, setBusy] = React.useState(false)
  // The F9 handler closes over its own render's state, so `busy` is stale there. A ref is read live,
  // which is what matters now the close takes a copy and stays in flight for seconds rather than
  // milliseconds — long enough for a second F9 to seal an empty session on top of the real one.
  const committingRef = React.useRef(false)

  const clientRef = React.useRef<ReturnType<typeof makeTrpcClient> | null>(null)
  if (clientRef.current === null) {
    try { clientRef.current = makeTrpcClient() } catch { /* no bridge in jsdom */ }
  }

  React.useEffect(() => {
    const client = clientRef.current
    if (!client) return
    ;(async () => {
      try {
        const data = await client.close.getExpected.query()
        setExpectedData(data)
        const last = await client.close.lastClose.query()
        setLastClose(last)
      } catch { /* IPC unavailable in test */ }
    })()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // F9 global binding → close screen is already the target; on step 1 it commits
  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === KEYMAP.closeDay.key && step === 1 && countedPiastres > 0) {
        e.preventDefault()
        handleCommit()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, countedRaw, reason])

  const countedPiastres = countedRaw ? parseMoney(countedRaw) : 0
  const expectedPiastres = expectedData?.expected ?? 0
  const diff = countedPiastres - expectedPiastres
  const tone = diffTone(diff)

  const diffBg = countedRaw === ''
    ? 'var(--surface-sunken)'
    : tone === 'in' ? 'var(--money-in-wash)' : tone === 'out' ? 'var(--money-out-wash)' : 'var(--warn-wash)'
  const diffFg = countedRaw === ''
    ? 'var(--text-muted)'
    : tone === 'in' ? 'var(--money-in)' : tone === 'out' ? 'var(--money-out)' : 'var(--warn)'
  const diffLabel = countedRaw === ''
    ? t('close.diff')
    : tone === 'in' ? t('close.match') : tone === 'out' ? t('close.short') : t('close.over')

  async function handleCommit() {
    if (countedPiastres <= 0 || committingRef.current) return
    const client = clientRef.current
    if (!client) return
    committingRef.current = true
    setBusy(true)
    try {
      const result = await client.close.closeDay.mutate({
        counted: countedPiastres,
        note: reason.trim() || undefined,
      })
      setLastClose(result.dayClose)
      setSummary(result.summary)
      setBackup(result.backup)
      // The close seals a session of movements and takes a copy, and both are read by screens that
      // are already mounted — the top bar most of all.
      invalidateMoney()
      invalidateBackup()
      setStep(2)
    } catch { /* surface to user if needed */ } finally {
      setBusy(false)
      committingRef.current = false
    }
  }

  function handleStartNew() {
    setStep(0)
    setCountedRaw('')
    setReason('')
    setLastClose(null)
    setSummary(null)
    setBackup(NO_BACKUP)
    // Reload expected for the new day
    const client = clientRef.current
    if (!client) return
    ;(async () => {
      try {
        const data = await client.close.getExpected.query()
        setExpectedData(data)
      } catch { /* IPC unavailable */ }
    })()
  }

  const stepMeta: Array<{ n: number; label: string }> = [
    { n: 1, label: t('close.step1') },
    { n: 2, label: t('close.step2') },
    { n: 3, label: t('close.step3') },
  ]
  const usbNudge = usbNudgeKey(backup)

  return (
    <div
      dir="rtl"
      style={{
        height: '100%',
        boxSizing: 'border-box',
        padding: 24,
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
        alignItems: 'center',
        overflowY: 'auto',
      }}
    >
      {/* Stepper */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 4 }}>
        {stepMeta.map((s, i) => (
          <React.Fragment key={s.n}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <span
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: i < step ? 'var(--money-in-solid)' : i === step ? 'var(--brand)' : 'var(--paper-200)',
                  color: i <= step ? 'var(--text-on-brand)' : 'var(--text-subtle)',
                  fontFamily: 'var(--font-number)',
                  fontWeight: 800,
                  fontSize: 17,
                }}
              >
                {i < step ? '✓' : s.n}
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-ui)',
                  fontWeight: i === step ? 800 : 500,
                  fontSize: 'var(--text-md)',
                  whiteSpace: 'nowrap',
                  color: i === step ? 'var(--text-strong)' : 'var(--text-subtle)',
                }}
              >
                {s.label}
              </span>
            </div>
            {i < 2 && (
              <span
                style={{
                  width: 56,
                  height: 2,
                  background: i < step ? 'var(--money-in-solid)' : 'var(--paper-300)',
                  borderRadius: 2,
                }}
              />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* STEP 0 — expected breakdown */}
      {step === 0 && (
        <div style={{
          width: 620,
          background: 'var(--surface-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-sm)',
          padding: '20px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: 0,
        }}>
          <div style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-lg)', fontWeight: 'var(--weight-bold)', color: 'var(--text-strong)', marginBottom: 16 }}>
            {t('close.step1')}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '13px 4px', borderBottom: '1px solid var(--border-subtle)' }}>
              <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-md)', color: 'var(--text-body)' }}>
                {t('close.opening')}
              </span>
              <MoneyAmount value={expectedData?.opening ?? 0} size="md" tone="neutral" weight={700} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '13px 4px', borderBottom: '1px solid var(--border-subtle)' }}>
              <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-md)', color: 'var(--text-body)' }}>
                {t('close.inflows')}
              </span>
              <MoneyAmount value={expectedData?.breakdown.in ?? 0} size="md" tone="in" weight={700} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '13px 4px', borderBottom: '1px solid var(--border-subtle)' }}>
              <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-md)', color: 'var(--text-body)' }}>
                {t('close.outflows')}
              </span>
              <MoneyAmount value={-(expectedData?.breakdown.out ?? 0)} size="md" tone="out" weight={700} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 4px 6px' }}>
              <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-lg)', fontWeight: 800, color: 'var(--text-strong)' }}>
                {t('close.expected')}
              </span>
              <MoneyAmount value={expectedPiastres} size="lg" weight={800} />
            </div>
          </div>
          {lastCheckpointText(lastClose) && (
            <div style={{ marginTop: 12, fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
              {lastCheckpointText(lastClose)}
            </div>
          )}
          <Button
            variant="primary"
            size="lg"
            fullWidth
            style={{ marginTop: 18 }}
            onClick={() => setStep(1)}
          >
            {t('close.goCount')}
          </Button>
        </div>
      )}

      {/* STEP 1 — count + diff */}
      {step === 1 && (
        <div style={{
          width: 620,
          background: 'var(--surface-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-sm)',
          padding: '20px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}>
          <div style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-lg)', fontWeight: 'var(--weight-bold)', color: 'var(--text-strong)' }}>
            {t('close.step2')}
          </div>

          {/* Hero count input — the largest figure in the product */}
          <HeroAmountField
            autoFocus
            size="lg"
            label={t('close.counted')}
            value={countedRaw}
            onChange={(e) => setCountedRaw(e.target.value)}
            placeholder="0.00"
          />

          {/* Diff callout */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '14px 18px',
            borderRadius: 'var(--radius-md)',
            background: diffBg,
          }}>
            <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-lg)', fontWeight: 700, color: diffFg }}>
              {diffLabel}
            </span>
            <MoneyAmount value={Math.abs(diff)} size="lg" tone={countedRaw === '' ? 'muted' : tone === 'warn' ? 'neutral' : tone} />
          </div>

          {/* Optional reason — shown only when there is a non-zero diff */}
          {countedRaw !== '' && diff !== 0 && (
            <Input
              label={t('close.reason')}
              placeholder={t('close.reasonPlaceholder')}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          )}

          <div style={{ display: 'flex', gap: 12 }}>
            <Button variant="secondary" size="lg" onClick={() => setStep(0)} style={{ flex: 1 }}>
              {t('close.back')}
            </Button>
            <Button
              variant="success"
              size="lg"
              fKey={KEYMAP.closeDay.key}
              disabled={countedPiastres <= 0 || busy}
              onClick={handleCommit}
              style={{ flex: 2 }}
            >
              {t('close.confirm')}
            </Button>
          </div>
        </div>
      )}

      {/* STEP 2 — day summary */}
      {step === 2 && lastClose && (
        <div style={{ width: 760, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <Badge tone="success" solid>{t('close.doneToday')}</Badge>
            <BackupPill {...backupPillProps(backup)} />
          </div>
          {usbNudge !== null && (
            <p
              role="status"
              style={{
                margin: 0,
                textAlign: 'center',
                fontFamily: 'var(--font-ui)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-medium)',
                color: 'var(--warn)',
              }}
            >
              {t(usbNudge)}
            </p>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <StatCard
              label={t('close.summaryExpected')}
              value={lastClose.expected}
              money
              tone="neutral"
            />
            <StatCard
              label={t('close.summaryCounted')}
              value={lastClose.counted}
              money
              tone="in"
            />
            <StatCard
              label={t('close.summaryDiff')}
              value={Math.abs(lastClose.diff)}
              money
              tone={lastClose.diff === 0 ? 'in' : lastClose.diff < 0 ? 'out' : 'neutral'}
              sub={lastClose.note ?? undefined}
            />
          </div>
          {summary && (
            <>
              <div style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-md)', fontWeight: 700, color: 'var(--text-strong)' }}>
                {t('close.sumHeading')}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 12 }}>
                <StatCard label={t('close.sumSales')} value={summary.sales} money tone="neutral" />
                <StatCard label={t('close.sumProfit')} value={summary.grossProfit} money tone={summary.grossProfit >= 0 ? 'in' : 'out'} />
                <StatCard label={t('close.sumNewCredit')} value={summary.newCredit} money tone="neutral" />
                <StatCard label={t('close.sumExpenses')} value={summary.expenses} money tone="out" />
              </div>
            </>
          )}
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleStartNew}
          >
            {t('close.startNew')}
          </Button>
        </div>
      )}
    </div>
  )
}
