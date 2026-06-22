import { createTRPCReact, type CreateTRPCReact } from '@trpc/react-query'
import type { TRPCLink, TRPCClientRuntime } from '@trpc/client'
import type { inferRouterInputs, inferRouterOutputs } from '@trpc/server'
import { ipcLink } from 'electron-trpc/renderer'
import superjson from 'superjson'
import type { AppRouter } from '../../main/trpc/router'

export const trpc: CreateTRPCReact<AppRouter, unknown> = createTRPCReact<AppRouter>()

// electron-trpc 0.7.1's ipcLink reads the data transformer off the client
// runtime (`runtime.transformer.serialize/deserialize`). tRPC v11 no longer
// seeds the runtime with a transformer — it's empty and the link config rejects
// one — so the link is given superjson here, matching the server's superjson.
const withTransformer =
  (link: TRPCLink<AppRouter>): TRPCLink<AppRouter> =>
  (runtime: TRPCClientRuntime) =>
    link({ ...runtime, transformer: superjson } as TRPCClientRuntime)

export const makeTrpcClient = () => trpc.createClient({ links: [withTransformer(ipcLink())] })

export type RouterInputs = inferRouterInputs<AppRouter>
export type RouterOutputs = inferRouterOutputs<AppRouter>
