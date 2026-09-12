import { QueryClient } from '@tanstack/react-query'
import { getQueryKey } from '@trpc/react-query'
import { trpc } from './trpc'

// The single QueryClient for the whole renderer. Lives here (not inline in main.tsx) so money
// mutations — including the sale/drawer flows that use the vanilla tRPC client and never touch a
// provider hook — can invalidate cross-cutting caches against the same instance.
export const queryClient = new QueryClient()

// Invalidate the queries that reflect a money movement but are read by a *different*, already-mounted
// screen — chiefly the always-mounted TopBar drawer pill (`cash.drawerBalance`) and the drawer ledger
// (`cash.listMovements`). Without this, those refresh only on the TopBar's periodic poll, so a sale /
// collection / payment / expense / drawer op looks like it "didn't update in real time".
export function invalidateMoney(): void {
  void queryClient.invalidateQueries({ queryKey: getQueryKey(trpc.cash.drawerBalance) })
  void queryClient.invalidateQueries({ queryKey: getQueryKey(trpc.cash.listMovements) })
}

// The backup pill is always on screen and polls only once a minute. The close takes a copy in Main,
// so without this the owner finishes a close and keeps looking at the pre-close status.
export function invalidateBackup(): void {
  void queryClient.invalidateQueries({ queryKey: getQueryKey(trpc.backup.status) })
}
