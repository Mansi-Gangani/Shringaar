import { supabase, unwrap } from './supabase/client'
import { removeAllUserFiles, removeFiles, uploadImage } from './storage.service'
import type { Profile, UserPreferences } from '@/types'

export async function getProfile(userId: string): Promise<Profile> {
  return unwrap<Profile>(await supabase.from('profiles').select('*').eq('id', userId).single())
}
export async function updateProfile(userId: string, patch: Partial<Pick<Profile, 'full_name' | 'preferred_style' | 'avatar_url' | 'style_category' | 'skin_tone' | 'undertone'>>): Promise<void> {
  unwrap(await supabase.from('profiles').update(patch).eq('id', userId).select('id').single())
}
export async function changeAvatar(userId: string, blob: Blob, previous: string | null): Promise<void> {
  const path = await uploadImage('profile-avatars', userId, blob)
  try {
    await updateProfile(userId, { avatar_url: path })
  } catch (e) {
    await removeFiles('profile-avatars', [path])
    throw e
  }
  await removeFiles('profile-avatars', [previous])
}
export async function getPreferences(userId: string): Promise<UserPreferences> {
  return unwrap<UserPreferences>(await supabase.from('user_preferences').select('*').eq('user_id', userId).single())
}
export async function updatePreferences(userId: string, patch: Partial<Pick<UserPreferences, 'theme' | 'preferred_colors' | 'preferred_occasions'>>): Promise<void> {
  unwrap(await supabase.from('user_preferences').update(patch).eq('user_id', userId).select('id').single())
}
export async function deleteAccount(userId: string): Promise<void> {
  await removeAllUserFiles(userId)
  unwrap(await supabase.rpc('delete_own_account'))
  await supabase.auth.signOut({ scope: 'local' })
}
