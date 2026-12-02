const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim().replace(/\/$/, '')
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()

function isSecretKey(k: string): boolean {
  if (k.startsWith('sb_secret_')) return true
  try {
    return JSON.parse(atob(k.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role'
  } catch {
    return false
  }
}

export const configProblem: string | null = !url || !key
  ? 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env, then restart.'
  : isSecretKey(key)
    ? 'A secret Supabase key was supplied. Replace it with the publishable (or anon) key and rotate the secret.'
    : null
export const supabaseUrl = url
export const supabaseKey = key
