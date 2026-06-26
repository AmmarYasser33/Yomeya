// Dev-only leveled logger for the renderer (mirrors main/lib/logger). debug/info/warn are
// silent unless Vite's dev build flag is set; error always emits. import.meta.env.DEV is
// replaced at build time, so debug/info/warn vanish from the shipped strict-CSP bundle.

type Level = 'debug' | 'info' | 'warn' | 'error'

export interface Logger {
  debug: (...args: unknown[]) => void
  info: (...args: unknown[]) => void
  warn: (...args: unknown[]) => void
  error: (...args: unknown[]) => void
}

const devEnabled = import.meta.env.DEV && import.meta.env.MODE !== 'test'

function emit(level: Level, scope: string, args: unknown[]): void {
  if (level !== 'error' && !devEnabled) return
  console[level](`[${scope}]`, ...args)
}

export function createLogger(scope: string): Logger {
  return {
    debug: (...args) => emit('debug', scope, args),
    info: (...args) => emit('info', scope, args),
    warn: (...args) => emit('warn', scope, args),
    error: (...args) => emit('error', scope, args),
  }
}
