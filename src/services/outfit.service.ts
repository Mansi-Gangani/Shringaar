import { fetchAll, supabase, unwrap } from './supabase/client'
import { removeFiles, uploadImage } from './storage.service'
import type { EditorMode, Outfit, OutfitItem, OutfitWithItems, Placement } from '@/types'
import type { Occasion } from '@/constants/wardrobe'

const attach = (outfits: Outfit[], items: OutfitItem[]): OutfitWithItems[] => {
  const by = new Map<string, OutfitItem[]>()
  for (const i of items) by.set(i.outfit_id, [...(by.get(i.outfit_id) ?? []), i])
  return outfits.map((o) => ({ ...o, items: (by.get(o.id) ?? []).sort((a, b) => a.z_index - b.z_index) }))
}

export async function listOutfits(): Promise<OutfitWithItems[]> {
  const [outfits, items] = await Promise.all([
    fetchAll<Outfit>((a, b) => supabase.from('outfits').select('*').order('created_at', { ascending: false }).order('id').range(a, b)),
    fetchAll<OutfitItem>((a, b) => supabase.from('outfit_items').select('*').order('id').range(a, b)),
  ])
  return attach(outfits, items)
}
export async function getOutfit(id: string): Promise<OutfitWithItems | null> {
  const outfit = unwrap<Outfit | null>(await supabase.from('outfits').select('*').eq('id', id).maybeSingle())
  if (!outfit) return null
  const items = unwrap<OutfitItem[]>(await supabase.from('outfit_items').select('*').eq('outfit_id', id))
  return attach([outfit], items)[0]
}

export interface SaveOutfitInput {
  id: string | null; title: string; mode: EditorMode; occasion: Occasion | null; background: string
  items: Placement[]; preview: Blob | null; previousPreview: string | null
}
/** Uploads the preview, then writes the outfit and its items in one database transaction. */
export async function saveOutfit(userId: string, input: SaveOutfitInput): Promise<string> {
  const path = input.preview ? await uploadImage('outfit-previews', userId, input.preview) : null
  const res = await supabase.rpc('save_outfit', {
    p_id: input.id, p_title: input.title, p_mode: input.mode, p_occasion: input.occasion,
    p_background: input.background, p_preview: path ?? input.previousPreview, p_items: input.items,
  })
  if (res.error) {
    await removeFiles('outfit-previews', [path])
    throw res.error
  }
  if (path) await removeFiles('outfit-previews', [input.previousPreview])
  return res.data as string
}
export async function setFavorite(id: string, is_favorite: boolean): Promise<void> {
  unwrap(await supabase.from('outfits').update({ is_favorite }).eq('id', id).select('id').single())
}
export async function updateOutfitMeta(id: string, title: string, occasion: Occasion | null): Promise<void> {
  unwrap(await supabase.from('outfits').update({ title, occasion }).eq('id', id).select('id').single())
}
export async function deleteOutfit(outfit: Outfit): Promise<void> {
  unwrap(await supabase.from('outfits').delete().eq('id', outfit.id).select('id').single())
  await removeFiles('outfit-previews', [outfit.preview_image_url])
}
