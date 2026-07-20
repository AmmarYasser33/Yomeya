import { useEffect, useRef } from 'react'
import { t } from '../../i18n'
import { Button, EmptyState } from '../../components'
import { makeTrpcClient } from '../../lib/trpc'

type Props = { screenKey: string; hasVideo: boolean; onClose: () => void }

export function HelpOverlay({ screenKey, hasVideo, onClose }: Props) {
  const clientRef = useRef<ReturnType<typeof makeTrpcClient> | null>(null)
  if (clientRef.current === null) {
    try { clientRef.current = makeTrpcClient() } catch { /* no bridge in test */ }
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(28,22,12,0.42)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
      }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={t('onboarding.helpTitle')}
        onClick={(e) => e.stopPropagation()}
        style={{
          background: 'var(--surface-card)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-modal)',
          padding: 'var(--space-6)',
          width: 'min(560px, 90vw)',
          maxHeight: '85vh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-4)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <span aria-hidden="true" style={{ display: 'inline-flex', width: 22, height: 22, color: 'var(--brand)' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.5-2 1.75-2 3.25" />
              <path d="M12 17h.01" />
            </svg>
          </span>
          <h2
            style={{
              fontFamily: 'var(--font-ui)',
              fontSize: 'var(--text-lg)',
              fontWeight: 'var(--weight-bold)',
              color: 'var(--text-strong)',
              margin: 0,
            }}
          >
            {t('onboarding.helpTitle')}
          </h2>
        </div>

        {hasVideo ? (
          <video
            controls
            src={`help-videos/${screenKey}.mp4`}
            style={{
              width: '100%',
              borderRadius: 'var(--radius-md)',
              background: 'var(--surface-sunken)',
            }}
          />
        ) : (
          <EmptyState
            title={t('onboarding.helpMissing')}
            action={<Button variant="primary" onClick={() => clientRef.current?.system.openWhatsapp.mutate({
              text: t('onboarding.whatsappPrefill').replace('{screen}', screenKey),
            }).catch(() => {})}>{t('onboarding.sendWhatsapp')}</Button>}
          />
        )}

        <div>
          <Button variant="secondary" onClick={onClose}>{t('common.close')}</Button>
        </div>
      </div>
    </div>
  )
}
