import * as React from 'react'
import { Wallet, CircleHelp } from 'lucide-react'
import { t, type TKey } from '../i18n'
import { MoneyAmount, BackupPill, Button } from '../components'
import { useAppStore } from '../stores/root'
import { useOnboardingStore } from '../stores/onboarding'
import { trpc } from '../lib/trpc'

export function TopBar(): React.JSX.Element {
  const route = useAppStore((s) => s.route)
  // The drawer balance and backup status are protected ("books") procedures. Fetch them only while
  // the books are open — in sales-only mode a fetch would return LOCKED and trip the re-lock link,
  // and the figures are private to the owner anyway.
  const booksLocked = useAppStore((s) => s.booksLocked)
  const drawerQuery = trpc.cash.drawerBalance.useQuery(undefined, {
    enabled: !booksLocked,
    refetchInterval: 10_000,
    refetchOnWindowFocus: true,
  })
  const backupQuery = trpc.backup.status.useQuery(undefined, {
    enabled: !booksLocked,
    refetchInterval: 60_000,
  })
  const questionKey = `screenQuestion.${route}` as TKey

  return (
    <header
      style={{
        height: 'var(--topbar-height)',
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 'var(--space-4)',
        paddingInline: 'var(--space-7)',
        background: 'var(--surface-card)',
        borderBottom: '1px solid var(--border-subtle)',
      }}
    >
      <h1
        style={{
          margin: 0,
          fontFamily: 'var(--font-ui)',
          fontSize: 'var(--text-xl)',
          fontWeight: 'var(--weight-bold)',
          color: 'var(--text-strong)',
        }}
      >
        {t(questionKey)}
      </h1>

      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
        {!booksLocked && (
          <>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
                padding: '7px var(--space-4)',
                borderRadius: 'var(--radius-full)',
                background: 'var(--money-in-wash)',
                border: '1px solid var(--money-in-border)',
              }}
            >
              <Wallet size={18} color="var(--money-in)" aria-hidden="true" />
              <span style={{ fontFamily: 'var(--font-ui)', fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-medium)', color: 'var(--money-in)' }}>
                {t('topBar.drawer')}
              </span>
              <MoneyAmount value={drawerQuery.data?.piastres ?? 0} size="sm" tone="in" />
            </span>
            <BackupPill status={backupQuery.data?.pillStatus ?? 'ok'} time={backupQuery.data?.lastTime ?? undefined} />
          </>
        )}
        <Button
          variant="ghost"
          size="sm"
          icon={<CircleHelp size={18} aria-hidden="true" />}
          onClick={() => useOnboardingStore.getState().openHelp()}
        >
          {t('onboarding.helpButton')}
        </Button>
      </div>
    </header>
  )
}
