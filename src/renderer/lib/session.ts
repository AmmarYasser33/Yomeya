import { makeTrpcClient } from './trpc'
import { useAppStore } from '../stores/root'

// The lock client surface this module needs — narrow so tests can inject a fake (mirrors unlockWithPin).
type LockClient = { settings: { lock: { mutate: () => Promise<unknown> } } }
type LockBooksClient = LockClient & { settings: { hasPin: { query: () => Promise<{ hasPin: boolean }> } } }

function defaultClient(): LockBooksClient | null {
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

// User-initiated full lock: revoke the session, then show the PIN screen. With no PIN stored that
// screen can never be opened, so the owner is taken to set one instead. When the answer is unknown it
// locks anyway: refusing could leave the books open while the owner believes them shut.
export async function lockBooks(client: LockBooksClient | null = defaultClient()): Promise<void> {
  let hasPin: boolean | null = null
  try {
    hasPin = client ? (await client.settings.hasPin.query()).hasPin : null
  } catch {
    hasPin = null
  }
  const store = useAppStore.getState()
  if (hasPin === false) {
    store.setBooksLocked(false) // nothing can lock without a PIN, so a leftover flag is stale
    store.setActiveSettingsSection('security')
    store.setRoute('settings')
    return
  }
  await revokeMainSession(client)
  store.lock()
}

// Lock screen "sale only": revoke the session, drop to POS-only, land on the sale screen.
export async function startSalesOnly(client: LockClient | null = defaultClient()): Promise<void> {
  await revokeMainSession(client)
  useAppStore.getState().enterSalesOnly()
  useAppStore.getState().setRoute('sale')
}
