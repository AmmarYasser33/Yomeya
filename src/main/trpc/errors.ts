import { TRPCError } from '@trpc/server'

export type AppCode = 'VALIDATION' | 'LOCKED' | 'NOT_FOUND' | 'CONFLICT' | 'INTERNAL' | 'FORBIDDEN'

const MAP: Record<AppCode, TRPCError['code']> = {
  VALIDATION: 'BAD_REQUEST',
  LOCKED: 'UNAUTHORIZED',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  INTERNAL: 'INTERNAL_SERVER_ERROR',
  FORBIDDEN: 'FORBIDDEN',
}

const APP_CODES = new Set<string>(Object.keys(MAP))

export interface AppErrorShape {
  code: AppCode
  messageKey: string
  details?: unknown
}

export function isAppErrorShape(value: unknown): value is AppErrorShape {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as { code?: unknown; messageKey?: unknown }
  return typeof candidate.code === 'string' && APP_CODES.has(candidate.code) && typeof candidate.messageKey === 'string'
}

export function appError(code: AppCode, messageKey: string, details?: unknown): TRPCError {
  return new TRPCError({ code: MAP[code], message: messageKey, cause: { code, messageKey, details } })
}
