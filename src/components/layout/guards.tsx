import { Navigate, Outlet, useLocation } from 'react-router'
import { PageLoader } from '@/components/common/states'
import { configProblem } from '@/services/supabase/config'
import { useAuth } from '@/store/auth.store'
import { SetupNotice } from './SetupNotice'

export function RequireAuth() {
  const { session, ready } = useAuth()
  const location = useLocation()
  if (configProblem) return <div className="mx-auto max-w-xl p-4 pt-16"><SetupNotice /></div>
  if (!ready) return <div className="p-6"><PageLoader /></div>
  if (!session) {
    // Keep the provider's explanation when an OAuth redirect comes back with an error.
    const reason = new URLSearchParams(location.search).get('error_description')
    const search = reason ? `?${new URLSearchParams({ error_description: reason })}` : ''
    return <Navigate to={{ pathname: '/login', search }} replace state={{ from: location.pathname + (reason ? '' : location.search) }} />
  }
  return <Outlet />
}
export function GuestOnly() {
  const { session, ready } = useAuth()
  const from = (useLocation().state as { from?: string } | null)?.from
  if (ready && session) return <Navigate to={from?.startsWith('/app') ? from : '/app'} replace />
  return <Outlet />
}
