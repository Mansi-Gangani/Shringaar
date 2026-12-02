import { createClient } from '@supabase/supabase-js'
import { configProblem, supabaseKey, supabaseUrl } from './config'

// When unconfigured, a placeholder keeps public pages working; auth and app routes are blocked.
export const supabase = createClient(
  configProblem ? 'http://unconfigured.invalid' : supabaseUrl,
  configProblem ? 'unconfigured' : supabaseKey,
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' } },
)

/** Throws the Supabase error, otherwise returns data. */
export function unwrap<T>(res: { data: unknown; error: unknown }): T {
  if (res.error) throw res.error
  return res.data as T
}
/** Reads every row in pages, past the API's per-request row cap. */
export async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const size = 1000
  const out: T[] = []
  for (let from = 0; ; from += size) {
    const rows = unwrap<T[]>(await page(from, from + size - 1))
    out.push(...rows)
    if (rows.length < size) return out
  }
}
