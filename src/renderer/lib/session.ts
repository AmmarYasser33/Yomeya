import { makeTrpcClient } from './trpc'
import { useAppStore } from '../stores/root'

// The lock client surface this module needs — narrow so tests can inject a fake (mirrors unlockWithPin).
type LockClient = { settings: { lock: { mutate: () => Promise<unknown> } } }

function defaultClient(): LockClient | null {
  try {
    return makeTrpcClient()
  } catch {
    return null // no IPC bridge under test/jsdom
  }
}

// Revoke the Main-side session token. Locking in the renderer alone is cosmetic: the token keeps its
// TTL and protected procedures keep passing until it lapses. Safe to call when already locked.
// Never touches UI state on its own.
export async function revokeMainSession(client: LockClient | null = defaultClient()): Promise<void> {
  try {
    await client?.settings.lock.mutate()
  } catch {
    /* bridge missing/offline — the reactive LOCKED guard still re-locks on the next protected call */
  }
}

// User-initiated full lock: revoke the session, then show the PIN screen.
export async function lockBooks(client: LockClient | null = defaultClient()): Promise<void> {
  await revokeMainSession(client)
  useAppStore.getState().lock()
}

// Lock screen "sale only": revoke the session, drop to POS-only, land on the sale screen.
export async function startSalesOnly(client: LockClient | null = defaultClient()): Promise<void> {
  await revokeMainSession(client)
  useAppStore.getState().enterSalesOnly()
  useAppStore.getState().setRoute('sale')
}
