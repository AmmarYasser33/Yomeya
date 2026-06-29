// tests/main/routers/reports-export-dir.test.ts
import { it, expect, beforeEach, vi } from 'vitest'
import { openDb, runMigrations } from '../../../src/main/db/client'
import { seed } from '../../../src/main/db/seed'
import { createCaller } from '../../../src/main/trpc/router'
import { __resetTokens } from '../../../src/main/auth/tokens'

// chooseExportDir lazy-imports electron at call time; mock it so the Node test run can exercise the
// folder-picker branch without a real window.
const { showOpenDialog } = vi.hoisted(() => ({ showOpenDialog: vi.fn() }))
vi.mock('electron', () => ({
  dialog: { showOpenDialog },
  BrowserWindow: { getFocusedWindow: () => null, getAllWindows: () => [] },
}))

let db: ReturnType<typeof openDb>
beforeEach(() => {
  db = openDb(':memory:')
  runMigrations(db)
  seed(db)
  __resetTokens()
  showOpenDialog.mockReset()
})

it('chooseExportDir returns the picked directory', async () => {
  showOpenDialog.mockResolvedValue({ canceled: false, filePaths: ['/tmp/exports'] })
  const caller = createCaller({ db, token: null })
  expect(await caller.reports.chooseExportDir()).toEqual({ dir: '/tmp/exports' })
})

it('chooseExportDir returns null when the owner cancels', async () => {
  showOpenDialog.mockResolvedValue({ canceled: true, filePaths: [] })
  const caller = createCaller({ db, token: null })
  expect(await caller.reports.chooseExportDir()).toEqual({ dir: null })
})
