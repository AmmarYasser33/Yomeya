import { contextBridge } from 'electron'

// tRPC bridge will be wired here in Task 2 (tRPC/IPC contracts)
contextBridge.exposeInMainWorld('api', {})
