// Typed-stub Google Drive client. The real googleapis SDK is not installed
// (network ops wait on OAuth credentials — see the external prerequisite).
// All functions throw 'backup.driveNotConfigured' until credentials are wired.
import { appError } from '../../trpc/errors'
import type { BackupManifest } from './snapshot'

export function getDriveAuthUrl(): string {
  throw appError('INTERNAL', 'backup.driveNotConfigured')
}

export async function exchangeCode(_code: string): Promise<void> {
  // safeStorage is used when real token persistence is wired; lazy import avoids
  // module-level Node dependency during renderer-side analysis.
  const { safeStorage } = await import('electron')
  void safeStorage // will be used when persisting the refresh token
  throw appError('INTERNAL', 'backup.driveNotConfigured')
}

export async function uploadSnapshot(_path: string): Promise<{ fileId: string }> {
  throw appError('INTERNAL', 'backup.driveNotConfigured')
}

export async function readDriveManifest(_fileId: string): Promise<BackupManifest> {
  throw appError('INTERNAL', 'backup.driveNotConfigured')
}
