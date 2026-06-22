import { exposeElectronTRPC } from 'electron-trpc/main'

if (process.contextIsolated) {
  exposeElectronTRPC()
}
