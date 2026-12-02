import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router/dom'
import { Toaster } from 'sonner'
import { useAuthSync } from '@/features/authentication/useAuthSync'
import { useTheme } from '@/store/theme.store'
import { router } from './router'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } },
})
function Shell() {
  useAuthSync()
  const theme = useTheme((s) => s.theme)
  return (
    <>
      <RouterProvider router={router} />
      <Toaster theme={theme} position="top-center" richColors closeButton />
    </>
  )
}
export const App = () => <QueryClientProvider client={queryClient}><Shell /></QueryClientProvider>
