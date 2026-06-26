import { randomUUID } from 'crypto'

const store = new Map<string, number>() // token -> expiresAtMs
let activeToken: string | null = null

export function issueToken(ttlMs = 15 * 60 * 1000): string {
  const token = randomUUID()
  store.set(token, Date.now() + ttlMs)
  return token
}

export function validateToken(token: string | null): boolean {
  if (!token) return false
  const exp = store.get(token)
  if (exp === undefined || exp < Date.now()) {
    store.delete(token)
    if (activeToken === token) activeToken = null
    return false
  }
  return true
}

export function revokeToken(token: string): void {
  store.delete(token)
  if (activeToken === token) activeToken = null
}

export function setActiveToken(token: string | null): void {
  activeToken = token
}

// Revoke the current session: drop the active token from the store and clear the pointer, so the
// next request's context carries no token and protected procedures lock again immediately.
export function clearActiveSession(): void {
  if (activeToken !== null) store.delete(activeToken)
  activeToken = null
}

export function getActiveToken(): string | null {
  if (activeToken !== null && !validateToken(activeToken)) return null
  return activeToken
}

export function __resetTokens(): void {
  store.clear()
  activeToken = null
}
