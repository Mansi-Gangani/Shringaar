import { fetchAll, supabase, unwrap } from './supabase/client'
import type { PlannerEntry, WearLog, WearLogItem } from '@/types'

export async function listEntries(from: string, to: string): Promise<PlannerEntry[]> {
  return unwrap<PlannerEntry[]>(await supabase.from('planner_entries').select('*').gte('planned_date', from).lte('planned_date', to).order('planned_date'))
}
export interface EntryInput { id?: string; outfit_id: string; planned_date: string; note: string }
/** One outfit per day: moving onto an occupied date is rejected, never silently overwritten. */
export async function saveEntry(userId: string, e: EntryInput): Promise<void> {
  const row = { outfit_id: e.outfit_id, planned_date: e.planned_date, note: e.note.trim() || null }
  const res = e.id
    ? await supabase.from('planner_entries').update(row).eq('id', e.id).select('id').single()
    : await supabase.from('planner_entries').insert({ ...row, user_id: userId }).select('id').single()
  if (res.error?.code === '23505') throw new Error('That date already has an outfit. Edit or remove it first.')
  unwrap(res)
}
export async function deleteEntry(id: string): Promise<void> {
  unwrap(await supabase.from('planner_entries').delete().eq('id', id).select('id').single())
}

export async function markWorn(outfitId: string, date: string): Promise<void> {
  unwrap(await supabase.rpc('mark_outfit_worn', { p_outfit_id: outfitId, p_date: date }))
}
export const listWearLogs = () =>
  fetchAll<WearLog>((a, b) => supabase.from('wear_logs').select('*').order('worn_date', { ascending: false }).order('id').range(a, b))
export const listWearLogItems = () =>
  fetchAll<WearLogItem>((a, b) => supabase.from('wear_log_items').select('*').order('wear_log_id').order('wardrobe_item_id').range(a, b))
export async function deleteWearLog(id: string): Promise<void> {
  unwrap(await supabase.from('wear_logs').delete().eq('id', id).select('id').single())
}
