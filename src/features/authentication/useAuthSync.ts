import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { supabase } from '@/services/supabase/client'
import { configProblem } from '@/services/supabase/config'
import { useAuth } from '@/store/auth.store'

/** Mirrors the Supabase session (restored from storage on reload) into app state. */
export function useAuthSync() {
  const client = useQueryClient()
  useEffect(() => {
    const { set } = useAuth.getState()
    if (configProblem) { set({ ready: true }); return }
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const previous = useAuth.getState().session?.user.id
      if (previous && previous !== session?.user.id) client.clear()
      set({ session, ready: true, ...(event === 'PASSWORD_RECOVERY' ? { recovery: true } : {}), ...(event === 'SIGNED_OUT' ? { recovery: false } : {}) })
    })
    return () => data.subscription.unsubscribe()
  }, [client])
}
