// @vitest-environment jsdom
// tests/renderer/screens/close.test.tsx
import { it, expect } from 'vitest'
import { diffTone, lastCheckpointText, backupPillProps, usbNudgeKey } from '../../../src/renderer/screens/close/CloseScreen'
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

it('usbNudgeKey: a copy that stayed on this PC says so, a copy that reached the stick says nothing', () => {
  // The close used to go green on the local copy alone, so an owner could spend months with every
  // copy on the same disk as the books and never be told.
  const at = Date.UTC(2026, 5, 30, 9, 0)
  expect(usbNudgeKey({ ok: true, at, usb: 'absent' })).toBe('close.usbAbsent')
  expect(usbNudgeKey({ ok: true, at, usb: 'failed' })).toBe('close.usbFailed')
  expect(usbNudgeKey({ ok: true, at, usb: 'copied' })).toBeNull()
  // With no copy at all the red pill already speaks; a second line would only repeat it.
  expect(usbNudgeKey({ ok: false, at: null, usb: null })).toBeNull()
})
