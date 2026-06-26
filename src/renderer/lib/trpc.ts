import { createTRPCReact, type CreateTRPCReact } from '@trpc/react-query'
import type { TRPCLink, TRPCClientRuntime } from '@trpc/client'
import type { inferRouterInputs, inferRouterOutputs } from '@trpc/server'
import { observable } from '@trpc/server/observable'
import { ipcLink } from 'electron-trpc/renderer'
import superjson from 'superjson'
import type { AppRouter } from '../../main/trpc/router'
import { isLockedError } from './appError'
import { createLogger } from './logger'

const log = createLogger('trpc')

export const trpc: CreateTRPCReact<AppRouter, unknown> = createTRPCReact<AppRouter>()

// Re-lock the UI whenever Main rejects a call with the LOCKED envelope — this covers both the first
// access to a protected ("books") procedure and a session token that expired silently mid-session.
// The concrete lock action is registered via setOnLocked to avoid a cycle with the Zustand store.
let onLocked: () => void = () => {}
export function setOnLocked(fn: () => void): void {
  onLocked = fn
}

const reLockLink: TRPCLink<AppRouter> = () => ({ op, next }) =>
  observable((observer) =>
    next(op).subscribe({
      next: (value) => observer.next(value),
      error: (err) => {
        if (isLockedError(err)) {
          log.debug(`${op.path} locked — re-locking`)
          onLocked()
        }
        observer.error(err)
      },
      complete: () => observer.complete(),
    }),
  )

// electron-trpc 0.7.1's ipcLink reads the data transformer off the client
// runtime (`runtime.transformer.serialize/deserialize`). tRPC v11 no longer
// seeds the runtime with a transformer — it's empty and the link config rejects
// one — so the link is given superjson here, matching the server's superjson.
const withTransformer =
  (link: TRPCLink<AppRouter>): TRPCLink<AppRouter> =>
  (runtime: TRPCClientRuntime) =>
    link({ ...runtime, transformer: superjson } as TRPCClientRuntime)

export const makeTrpcClient = () => trpc.createClient({ links: [reLockLink, withTransformer(ipcLink())] })

export type RouterInputs = inferRouterInputs<AppRouter>
export type RouterOutputs = inferRouterOutputs<AppRouter>
