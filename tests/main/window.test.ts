import { describe, it, expect } from 'vitest'
import { WEB_PREFERENCES, navigationDenied } from '../../src/main/window'

describe('window security', () => {
  it('locks the renderer down', () => {
    expect(WEB_PREFERENCES.contextIsolation).toBe(true)
    expect(WEB_PREFERENCES.sandbox).toBe(true)
    expect(WEB_PREFERENCES.nodeIntegration).toBe(false)
  })
  it('denies external navigation', () => {
    expect(navigationDenied('https://evil.example')).toBe(true)
    expect(navigationDenied('file:///app/index.html')).toBe(true)
    expect(navigationDenied('')).toBe(true)
  })
})
