import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { GlobalSearchProvider } from '@/components/search/GlobalSearchProvider'
import { QuickCreateProvider } from '@/components/quick-create/QuickCreateProvider'

const queryClient = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <GlobalSearchProvider>
          <QuickCreateProvider>
            <App />
          </QuickCreateProvider>
        </GlobalSearchProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
