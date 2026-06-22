import { TRPCError } from '@trpc/server'

export type AppCode = 'VALIDATION' | 'LOCKED' | 'NOT_FOUND' | 'CONFLICT' | 'INTERNAL'

const MAP: Record<AppCode, TRPCError['code']> = {
  VALIDATION: 'BAD_REQUEST',
  LOCKED: 'UNAUTHORIZED',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  INTERNAL: 'INTERNAL_SERVER_ERROR',
}

export function appError(code: AppCode, messageKey: string, details?: unknown): TRPCError {
  return new TRPCError({ code: MAP[code], message: messageKey, cause: { code, messageKey, details } })
}
