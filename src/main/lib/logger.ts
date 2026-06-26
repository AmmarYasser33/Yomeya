// Dev-only leveled logger for the main process. debug/info/warn are silent unless
// the dev signal is present; error always emits. electron-vite dev sets
// ELECTRON_RENDERER_URL (also relied on in main/index.ts); YOMEYA_DEBUG=1 force-enables
// it for a built app or e2e. No electron import, so it stays silent under vitest.

type Level = 'debug' | 'info' | 'warn' | 'error'

export interface Logger {
  debug: (...args: unknown[]) => void
  info: (...args: unknown[]) => void
  warn: (...args: unknown[]) => void
  error: (...args: unknown[]) => void
}

function devEnabled(): boolean {
  return Boolean(process.env.ELECTRON_RENDERER_URL) || process.env.YOMEYA_DEBUG === '1'
}

function stamp(): string {
  return new Date().toISOString().slice(11, 23)
}

function emit(level: Level, scope: string, args: unknown[]): void {
  if (level !== 'error' && !devEnabled()) return
  console[level](`${stamp()} ${level.toUpperCase()} [${scope}]`, ...args)
}

export function createLogger(scope: string): Logger {
  return {
    debug: (...args) => emit('debug', scope, args),
    info: (...args) => emit('info', scope, args),
    warn: (...args) => emit('warn', scope, args),
    error: (...args) => emit('error', scope, args),
  }
}
