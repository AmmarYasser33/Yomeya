import { it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createLogger } from '../../../src/main/lib/logger'

const ENV_KEYS = ['ELECTRON_RENDERER_URL', 'YOMEYA_DEBUG'] as const
const saved: Record<string, string | undefined> = {}

beforeEach(() => {
  for (const k of ENV_KEYS) {
    saved[k] = process.env[k]
    delete process.env[k]
  }
  vi.spyOn(console, 'debug').mockImplementation(() => {})
  vi.spyOn(console, 'info').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  for (const k of ENV_KEYS) {
    if (saved[k] === undefined) delete process.env[k]
    else process.env[k] = saved[k]
  }
  vi.restoreAllMocks()
})

it('stays silent for debug/info/warn when not in dev', () => {
  const log = createLogger('db')
  log.debug('x'); log.info('y'); log.warn('z')
  expect(console.debug).not.toHaveBeenCalled()
  expect(console.info).not.toHaveBeenCalled()
  expect(console.warn).not.toHaveBeenCalled()
})

it('always emits error even when not in dev', () => {
  const log = createLogger('ipc')
  log.error('boom')
  expect(console.error).toHaveBeenCalledOnce()
})

it('emits all levels when the dev signal is set', () => {
  process.env.ELECTRON_RENDERER_URL = 'http://localhost:5173'
  const log = createLogger('app')
  log.debug('a'); log.info('b'); log.warn('c')
  expect(console.debug).toHaveBeenCalledOnce()
  expect(console.info).toHaveBeenCalledOnce()
  expect(console.warn).toHaveBeenCalledOnce()
})

it('YOMEYA_DEBUG=1 force-enables dev levels', () => {
  process.env.YOMEYA_DEBUG = '1'
  const log = createLogger('app')
  log.info('hi')
  expect(console.info).toHaveBeenCalledOnce()
})

it('routes each level to the matching console method and tags the scope', () => {
  process.env.YOMEYA_DEBUG = '1'
  const log = createLogger('ipc')
  log.warn('careful')
  const [prefix, message] = (console.warn as unknown as { mock: { calls: unknown[][] } }).mock.calls[0]
  expect(String(prefix)).toContain('[ipc]')
  expect(message).toBe('careful')
})

it('passes extra args through so Error stacks survive', () => {
  process.env.YOMEYA_DEBUG = '1'
  const log = createLogger('ipc')
  const err = new Error('nope')
  log.error('failed', err)
  const call = (console.error as unknown as { mock: { calls: unknown[][] } }).mock.calls[0]
  expect(call).toContain(err)
})
