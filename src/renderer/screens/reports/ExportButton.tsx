import * as React from 'react'
import { Download } from 'lucide-react'
import { Button, Toast } from '../../components'
import { t } from '../../i18n'
import { trpc } from '../../lib/trpc'
import type { RouterInputs } from '../../lib/trpc'

type ReportName = RouterInputs['reports']['exportCsv']['report']
type ReportPeriod = RouterInputs['reports']['exportCsv']['period']

interface ExportToast {
  tone: 'success' | 'danger'
  title: string
  message?: string
}

export interface ExportButtonProps {
  report: ReportName
  period: ReportPeriod
}

/** Pick a folder, write the active report's CSV there, and confirm with a toast (or report failure). */
export function ExportButton({ report, period }: ExportButtonProps): React.JSX.Element {
  const [toast, setToast] = React.useState<ExportToast | null>(null)
  const chooseDir = trpc.reports.chooseExportDir.useMutation()
  const exportCsv = trpc.reports.exportCsv.useMutation()
  const busy = chooseDir.isPending || exportCsv.isPending

  async function run(): Promise<void> {
    try {
      const { dir } = await chooseDir.mutateAsync()
      if (!dir) return
      const { path } = await exportCsv.mutateAsync({ report, period, dir })
      setToast({ tone: 'success', title: t('reports.exportDone'), message: path })
    } catch {
      setToast({ tone: 'danger', title: t('reports.exportFailed') })
    }
  }

  return (
    <>
      <Button variant="secondary" size="sm" icon={<Download size={18} aria-hidden />} disabled={busy} onClick={run}>
        {t('reports.export')}
      </Button>
      {toast && (
        <div style={{ position: 'fixed', insetBlockEnd: 'var(--space-6)', insetInlineStart: 'var(--space-6)', zIndex: 60 }}>
          <Toast tone={toast.tone} title={toast.title} message={toast.message} onClose={() => setToast(null)} />
        </div>
      )}
    </>
  )
}
