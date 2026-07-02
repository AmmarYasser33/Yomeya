import { readFileSync, writeFileSync, existsSync, rmSync } from 'fs'
import type { SignedLicense } from './verify'
import type { SignedStore } from './trial'

export type LicenseStore = {
  read: () => SignedLicense | null
  write: (l: SignedLicense) => void
  clear: () => void
}

export function makeMemoryStore(): LicenseStore {
  let held: SignedLicense | null = null
  return {
    read: () => held,
    write: (l) => { held = l },
    clear: () => { held = null },
  }
}

export function makeSafeStorageStore(filePath: string): LicenseStore {
  // safeStorage is imported lazily so the module loads in non-electron test envs
  return {
    read() {
      if (!existsSync(filePath)) return null
      try {
        const { safeStorage } = require('electron')
        const plain = safeStorage.decryptString(readFileSync(filePath))
        return JSON.parse(plain) as SignedLicense
      } catch {
        return null
      }
    },
    write(l) {
      const { safeStorage } = require('electron')
      writeFileSync(filePath, safeStorage.encryptString(JSON.stringify(l)))
    },
    clear() {
      if (existsSync(filePath)) rmSync(filePath)
    },
  }
}

export function makeMemorySignedStore(): SignedStore {
  const held: Record<string, string> = {}
  return {
    get: (k) => held[k] ?? null,
    set: (k, v) => { held[k] = v },
  }
}

export function makeSafeStorageSignedStore(filePath: string): SignedStore {
  // safeStorage is imported lazily so the module loads in non-electron test envs
  function readAll(): Record<string, string> {
    if (!existsSync(filePath)) return {}
    try {
      const { safeStorage } = require('electron')
      const plain = safeStorage.decryptString(readFileSync(filePath))
      return JSON.parse(plain) as Record<string, string>
    } catch {
      return {}
    }
  }
  return {
    get(k) {
      return readAll()[k] ?? null
    },
    set(k, v) {
      const { safeStorage } = require('electron')
      const obj = readAll()
      obj[k] = v
      writeFileSync(filePath, safeStorage.encryptString(JSON.stringify(obj)))
    },
  }
}
