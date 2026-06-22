import { randomUUID } from 'crypto'

const store = new Map<string, number>() // token -> expiresAtMs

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
    return false
  }
  return true
}

export function revokeToken(token: string): void {
  store.delete(token)
}

export function __resetTokens(): void {
  store.clear()
}
