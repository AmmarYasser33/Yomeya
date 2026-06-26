import { dict } from '../i18n/ar'
import { createLogger } from './logger'

const log = createLogger('trpc')

export interface AppEnvelope {
  code: string
  messageKey: string
  details?: unknown
}

function obj(v: unknown): Record<string, unknown> | undefined {
  return v !== null && typeof v === 'object' ? (v as Record<string, unknown>) : undefined
}

// The server's errorFormatter attaches the frozen { code, messageKey, details } envelope at the
// error shape's data.app (see main/trpc/trpc.ts). Depending on where in the client pipeline we catch,
// it surfaces as err.data.app or err.shape.data.app (or err.cause.app for a freshly thrown error).
export function appEnvelope(err: unknown): AppEnvelope | null {
  const e = obj(err)
  const app = obj(e?.data)?.app ?? obj(obj(e?.shape)?.data)?.app ?? obj(e?.cause)?.app
  const a = obj(app)
  if (a && typeof a.code === 'string' && typeof a.messageKey === 'string') {
    return { code: a.code, messageKey: a.messageKey, details: a.details }
  }
  return null
}

// The standard tRPC error code survives transport even when the custom envelope is stripped.
function trpcCode(err: unknown): string | undefined {
  const e = obj(err)
  const code = obj(e?.data)?.code ?? obj(obj(e?.shape)?.data)?.code
  return typeof code === 'string' ? code : undefined
}

export function isLockedError(err: unknown): boolean {
  // LOCKED is the only AppCode mapped to UNAUTHORIZED (see main/trpc/errors.ts), so the standard
  // code is an unambiguous, transport-robust signal even if data.app is unavailable.
  return appEnvelope(err)?.code === 'LOCKED' || trpcCode(err) === 'UNAUTHORIZED'
}

function lookup(key: string): string | undefined {
  let node: unknown = dict
  for (const part of key.split('.')) {
    if (node === null || typeof node !== 'object') return undefined
    node = (node as Record<string, unknown>)[part]
  }
  return typeof node === 'string' ? node : undefined
}

// Map a server error to a user-facing Arabic string. The server sets TRPCError.message to the i18n
// messageKey, so err.message is a reliable fallback when the structured envelope is stripped in
// transport. Unknown keys and non-envelope errors (network, unexpected) fall back to the generic
// message — never a raw key like "auth.locked".
export function appErrorMessage(err: unknown): string {
  const env = appEnvelope(err)
  const o = obj(err)
  const fallbackKey = o && typeof o.message === 'string' ? o.message : undefined
  const key = env?.messageKey ?? fallbackKey
  const msg = key ? lookup(key) : undefined
  if (!msg) log.warn('unmapped error message', { key, err })
  return msg ?? dict.common.error
}
