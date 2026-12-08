import { supabase } from './supabase/client'

const redirect = (path: string) => `${window.location.origin}${path}`
const check = <T extends { error: unknown }>(r: T): T => { if (r.error) throw r.error; return r }

export const signIn = async (email: string, password: string) => { check(await supabase.auth.signInWithPassword({ email, password })) }
export async function signUp(email: string, password: string, fullName: string, styleCategory = ''): Promise<{ needsVerification: boolean }> {
  const { data } = check(await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName, ...(styleCategory ? { style_category: styleCategory } : {}) }, emailRedirectTo: redirect('/verify-email') } }))
  return { needsVerification: !data.session }
}
export const signInWithGoogle = async () => { check(await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirect('/app') } })) }
export const resendVerification = async (email: string) => { check(await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: redirect('/verify-email') } })) }
export const requestPasswordReset = async (email: string) => { check(await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirect('/reset-password') })) }
export const updatePassword = async (password: string) => { check(await supabase.auth.updateUser({ password })) }
export const signOut = async () => { check(await supabase.auth.signOut()) }
