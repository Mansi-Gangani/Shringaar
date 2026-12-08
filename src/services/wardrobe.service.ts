import { fetchAll, supabase, unwrap } from './supabase/client'
import { removeFiles } from './storage.service'
import { PAGE_SIZE, type Category, type Occasion, type Season } from '@/constants/wardrobe'
import type { ColorKey } from '@/constants/colors'
import type { WardrobeItem } from '@/types'

type WardrobeSort = 'newest' | 'oldest' | 'most-worn' | 'least-worn' | 'name'
export interface WardrobeFilters {
  search: string; category: Category | ''; subcategory: string; color: ColorKey | ''
  occasion: Occasion | ''; season: Season | ''; sort: WardrobeSort
}
export type WardrobeInput = Omit<WardrobeItem, 'id' | 'user_id' | 'times_worn' | 'created_at' | 'updated_at'>

/** Quotes a user's search term so it is safe inside a PostgREST `or` filter. */
function likeTerm(term: string): string {
  // `%`, `_` and `\` are matched literally; PostgREST treats `*` as `%`, so it becomes `_`.
  const literal = term.trim().replace(/[\\%_]/g, (c) => `\\${c}`).replace(/\*/g, '_')
  return `"%${literal.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}%"`
}

export async function listItems(f: WardrobeFilters, page: number): Promise<{ items: WardrobeItem[]; total: number }> {
  let q = supabase.from('wardrobe_items').select('*', { count: 'exact' })
  if (f.search.trim()) { const t = likeTerm(f.search); q = q.or(['name', 'description', 'variant', 'fabric', 'craft', 'pattern', 'primary_color_name', 'secondary_color_name'].map((c) => `${c}.ilike.${t}`).join(',')) }
  if (f.category) q = q.eq('category', f.category)
  if (f.subcategory) q = q.eq('subcategory', f.subcategory)
  if (f.color) q = q.or(`primary_color.eq.${f.color},secondary_color.eq.${f.color}`)
  if (f.occasion) q = q.contains('occasions', [f.occasion])
  if (f.season) q = q.contains('seasons', [f.season])
  if (f.sort === 'most-worn') q = q.order('times_worn', { ascending: false })
  if (f.sort === 'least-worn') q = q.order('times_worn', { ascending: true })
  if (f.sort === 'name') q = q.order('name', { ascending: true })
  q = q.order('created_at', { ascending: f.sort === 'oldest' }).order('id')
  const res = await q.range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1)
  return { items: unwrap<WardrobeItem[]>(res), total: res.count ?? 0 }
}
export const listAllItems = () =>
  fetchAll<WardrobeItem>((a, b) => supabase.from('wardrobe_items').select('*').order('created_at', { ascending: false }).order('id').range(a, b))

export async function getItem(id: string): Promise<WardrobeItem | null> {
  return unwrap<WardrobeItem | null>(await supabase.from('wardrobe_items').select('*').eq('id', id).maybeSingle())
}
export async function createItem(userId: string, input: WardrobeInput): Promise<WardrobeItem> {
  return unwrap<WardrobeItem>(await supabase.from('wardrobe_items').insert({ ...input, user_id: userId }).select().single())
}
export async function updateItem(id: string, input: WardrobeInput): Promise<WardrobeItem> {
  return unwrap<WardrobeItem>(await supabase.from('wardrobe_items').update(input).eq('id', id).select().single())
}
export async function deleteItem(item: WardrobeItem): Promise<void> {
  unwrap(await supabase.from('wardrobe_items').delete().eq('id', item.id).select('id').single())
  await removeFiles('wardrobe-images', [item.image_url])
  await removeFiles('mannequin-assets', [item.mannequin_asset_url])
}
