import type { Session } from '@supabase/supabase-js'
import { create } from 'zustand'

interface AuthState { session: Session | null; ready: boolean; recovery: boolean; set: (s: Partial<Omit<AuthState, 'set'>>) => void }
export const useAuth = create<AuthState>((set) => ({ session: null, ready: false, recovery: false, set: (s) => set(s) }))
export const useUserId = () => useAuth((s) => s.session?.user.id ?? '')
