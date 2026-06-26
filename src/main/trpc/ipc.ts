import { ipcMain } from 'electron'
import type { IpcMainEvent } from 'electron'
import { getErrorShape, TRPCError } from '@trpc/server'
import type { ProcedureType } from '@trpc/server'
import superjson from 'superjson'
import { appRouter } from './router'
import { createContext } from './context'
import { createLogger } from '../lib/logger'

const log = createLogger('ipc')

// Minimal tRPC-v11 IPC bridge. electron-trpc 0.7.1's main-side handler targets
// tRPC v10 (a `router.getErrorShape` method, `callProcedure` with `rawInput`)
// and throws on v11; only its preload bridge and renderer link stay compatible.
// This replaces the main handler, driving the router through its own
// `createCaller` and `getErrorShape` so input validation, middleware, and the
// error envelope match the server definition exactly. The app has no
// subscriptions, so only request/response is handled.

const CHANNEL = 'electron-trpc'
const deserialize = superjson.deserialize as (payload: unknown) => unknown

interface Operation {
  id: number | string
  type: ProcedureType
  path: string
  input?: unknown
}
type IpcRequest = { method: 'request'; operation: Operation } | { method: 'subscription.stop'; id: number }

const asTrpcError = (cause: unknown): TRPCError =>
  cause instanceof TRPCError ? cause : new TRPCError({ code: 'INTERNAL_SERVER_ERROR', cause })

export function attachTrpcIpc(): void {
  ipcMain.on(CHANNEL, (event: IpcMainEvent, request: IpcRequest) => {
    if (request.method === 'request') void handleRequest(event, request.operation)
  })
}

async function handleRequest(event: IpcMainEvent, op: Operation): Promise<void> {
  const reply = (response: unknown): void => {
    if (!event.sender.isDestroyed()) event.reply(CHANNEL, response)
  }
  const input = op.input === undefined ? undefined : deserialize(op.input)
  const startedAt = Date.now()
  let ctx: Awaited<ReturnType<typeof createContext>> | undefined
  try {
    if (op.type === 'subscription') {
      throw new TRPCError({ code: 'NOT_IMPLEMENTED', message: 'subscriptions are not supported' })
    }
    ctx = await createContext({ event })
    const caller = appRouter.createCaller(ctx) as Record<string, unknown>
    const parts = op.path.split('.')
    const parent = parts.slice(0, -1).reduce<Record<string, unknown> | undefined>(
      (node, key) => node?.[key] as Record<string, unknown> | undefined,
      caller,
    )
    const procedure = parent?.[parts[parts.length - 1]]
    if (typeof procedure !== 'function') {
      throw new TRPCError({ code: 'NOT_FOUND', message: `No procedure on path "${op.path}"` })
    }
    const data = await (procedure as (input: unknown) => Promise<unknown>).call(parent, input)
    log.debug(`${op.path} ${Date.now() - startedAt}ms`)
    reply({ id: op.id, result: { type: 'data', data: superjson.serialize(data) } })
  } catch (cause) {
    const error = asTrpcError(cause)
    log.error(`${op.path} failed`, error)
    const shape = getErrorShape({
      config: appRouter._def._config,
      error,
      type: op.type,
      path: op.path,
      input,
      ctx,
    })
    reply({ id: op.id, error: superjson.serialize(shape) })
  }
}
