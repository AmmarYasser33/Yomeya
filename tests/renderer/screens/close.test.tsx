// @vitest-environment jsdom
// tests/renderer/screens/close.test.tsx
import { it, expect } from 'vitest'
import { diffTone, lastCheckpointText, backupPillProps } from '../../../src/renderer/screens/close/CloseScreen'
import { formatDateTime } from '../../../src/renderer/i18n'

it('maps the close diff to a semantic tone', () => {
  expect(diffTone(0)).toBe('in')      // مطابق = green
  expect(diffTone(-500)).toBe('out')  // عجز = red
  expect(diffTone(500)).toBe('warn')  // زيادة = amber
})

it('lastCheckpointText: null when no close, label + time otherwise', () => {
  expect(lastCheckpointText(null)).toBeNull()
  const close = { id: 1, businessDate: '2026-06-30', opening: 0, expected: 0, counted: 0, diff: 0, note: null, createdAt: Date.UTC(2026, 5, 30, 9, 0) }
  const text = lastCheckpointText(close)!
  expect(text).toContain(formatDateTime(close.createdAt))
})

it('backupPillProps: a copy that happened is calm and stamped, one that did not is a nudge', () => {
  // The close screen used to show a hardcoded green pill whatever happened, which is the one place
  // the owner would believe it.
  const at = Date.UTC(2026, 5, 30, 9, 0)
  expect(backupPillProps({ ok: true, at, usb: 'copied' })).toEqual({ status: 'ok', time: formatDateTime(at) })
  expect(backupPillProps({ ok: false, at: null, usb: null })).toEqual({ status: 'stale', time: undefined })
})
