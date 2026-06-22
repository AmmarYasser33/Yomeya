import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { trpc, makeTrpcClient } from './lib/trpc'
import { Shell } from './app/Shell'
import './styles/index.css'

const rootEl = document.getElementById('root')
if (!rootEl) throw new Error('Root element not found')

const qc = new QueryClient()
const trpcClient = makeTrpcClient()

createRoot(rootEl).render(
  <StrictMode>
    <trpc.Provider client={trpcClient} queryClient={qc}>
      <QueryClientProvider client={qc}>
        <Shell />
      </QueryClientProvider>
    </trpc.Provider>
  </StrictMode>,
)
