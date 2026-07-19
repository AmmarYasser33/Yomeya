// @vitest-environment jsdom
// tests/renderer/lib/printHtml.test.ts
import { it, expect, vi } from 'vitest'
import { printHtml } from '../../../src/renderer/lib/printHtml'

it('appends a hidden same-origin iframe carrying the given html via srcdoc', () => {
  printHtml('<p>hi</p>')
  const iframe = document.body.querySelector('iframe')
  expect(iframe).not.toBeNull()
  expect(iframe!.getAttribute('aria-hidden')).toBe('true')
  expect(iframe!.getAttribute('srcdoc')).toBe('<p>hi</p>')
})

it('prints the iframe window once it loads', () => {
  printHtml('<p>hi</p>')
  const iframe = document.body.querySelector('iframe') as HTMLIFrameElement
  const print = vi.fn()
  const focus = vi.fn()
  const addEventListener = vi.fn()
  Object.defineProperty(iframe, 'contentWindow', {
    value: { print, focus, addEventListener },
    configurable: true,
  })
  iframe.onload?.(new Event('load'))
  expect(print).toHaveBeenCalledOnce()
})
