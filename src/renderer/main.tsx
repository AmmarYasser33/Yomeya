import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { trpc, makeTrpcClient, setOnLocked } from './lib/trpc'
import { queryClient as qc } from './lib/queryClient'
import { useAppStore } from './stores/root'
import { Shell } from './app/Shell'
import './styles/index.css'

const rootEl = document.getElementById('root')
if (!rootEl) throw new Error('Root element not found')

const trpcClient = makeTrpcClient()

// Any call that comes back LOCKED (first books access, or an expired session) re-shows the lock screen.
setOnLocked(() => useAppStore.getState().lock())

createRoot(rootEl).render(
  <StrictMode>
    <trpc.Provider client={trpcClient} queryClient={qc}>
      <QueryClientProvider client={qc}>
        <Shell />
      </QueryClientProvider>
    </trpc.Provider>
  </StrictMode>,
)
