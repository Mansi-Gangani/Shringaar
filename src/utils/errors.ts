/** Turns Supabase / network errors into messages a person can act on. */
export function errorMessage(error: unknown): string {
  const e = (error ?? {}) as { message?: string; code?: string }
  const msg = e.message ?? ''
  if (/invalid login credentials/i.test(msg)) return 'Incorrect email or password.'
  if (/email not confirmed/i.test(msg)) return 'Verify your email address before signing in.'
  if (/already registered/i.test(msg)) return 'An account with this email already exists.'
  if (/rate limit|too many/i.test(msg)) return 'Too many attempts. Wait a moment and try again.'
  if (/failed to fetch|network|load failed/i.test(msg)) return 'Could not reach the server. Check your connection and try again.'
  if (e.code === '23505') return 'That already exists.'
  if (e.code === '42501' || /row-level security/i.test(msg)) return 'You do not have permission to do that.'
  if (e.code === '23514') return 'Some details are not valid. Check the form and try again.'
  return msg || 'Something went wrong. Please try again.'
}
