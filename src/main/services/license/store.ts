import { readFileSync, writeFileSync, existsSync, rmSync } from 'fs'
import type { SignedLicense } from './verify'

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
