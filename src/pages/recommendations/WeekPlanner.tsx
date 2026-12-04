import { CalendarCheck, CalendarRange } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { StorageImage } from '@/components/common/StorageImage'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, Select } from '@/components/ui/field'
import { OCCASIONS, SEASONS, titleCase, type Occasion, type Season } from '@/constants/wardrobe'
import { saveSuggestion } from '@/features/outfit-studio/saveSuggestion'
import { useAction, usePlanner } from '@/hooks/queries'
import { saveEntry } from '@/services/planner.service'
import { planWeek, type DayPlan } from '@/services/recommendation.service'
import { useUserId } from '@/store/auth.store'
import type { ColorKey } from '@/constants/colors'
import type { StyleCategory, WardrobeItem } from '@/types'
import { addDays, formatDate, todayISO } from '@/utils/date'

const MIX = 'mix'
const weekday = (d: string) => formatDate(d, { weekday: 'short', day: 'numeric', month: 'short' })

export function WeekPlanner({ wardrobe, favourites, preferredColors, styleCategory }: {
  wardrobe: WardrobeItem[]; favourites: Occasion[]; preferredColors?: ColorKey[]; styleCategory?: StyleCategory | null
}) {
  const uid = useUserId()
  const start = todayISO(), end = addDays(start, 6)
  const planned = usePlanner(start, end)
  const [occasion, setOccasion] = useState<string>(favourites.length > 1 ? MIX : '')
  const [season, setSeason] = useState<Season | ''>('')
  const [plan, setPlan] = useState<DayPlan[] | null>(null)
  const taken = new Set((planned.data ?? []).map((p) => p.planned_date))

  const generate = () => {
    const dates = Array.from({ length: 7 }, (_, i) => addDays(start, i)).filter((d) => !taken.has(d))
    const occasions = occasion === MIX ? favourites : [occasion as Occasion | '']
    setPlan(planWeek(wardrobe, { dates, occasions, season, preferredColors, styleCategory }))
  }
  const saveAll = useAction(async (days: DayPlan[]) => {
    let saved = 0
    for (const d of days) {
      if (!d.suggestion) continue
      const outfitId = await saveSuggestion(uid, d.suggestion, d.occasion)
      await saveEntry(uid, { outfit_id: outfitId, planned_date: d.date, note: '' })
      saved++
    }
    return saved
  }, { refresh: ['outfits', 'planner'], onDone: (n) => { setPlan(null); toast.success(`${n} outfit${n === 1 ? '' : 's'} added to your planner`) } })

  const ready = plan?.filter((d) => d.suggestion) ?? []
  return (
    <Card className="mb-5 space-y-4" role="region" aria-label="Plan my week">
      <div>
        <h2 className="flex items-center gap-2 font-semibold"><CalendarRange className="size-5 text-accent-text" aria-hidden />Plan my week</h2>
        <p className="mt-1 text-sm text-muted">Picks a different complete outfit for each of the next 7 days, avoiding repeats where your wardrobe allows. Days that already have a plan are skipped.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Occasion">
          <Select value={occasion} onChange={(e) => setOccasion(e.target.value)}>
            <option value="">Any occasion</option>
            {favourites.length > 1 && <option value={MIX}>Mix my favourite occasions</option>}
            {OCCASIONS.map((o) => <option key={o} value={o}>{titleCase(o)}</option>)}
          </Select>
        </Field>
        <Field label="Season"><Select value={season} onChange={(e) => setSeason(e.target.value as Season | '')}><option value="">Any season</option>{SEASONS.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}</Select></Field>
        <Button className="self-end" disabled={planned.isLoading || taken.size === 7} onClick={generate}><CalendarCheck />{plan ? 'Plan again' : 'Plan my week'}</Button>
      </div>
      {taken.size === 7 && <p className="text-sm text-muted">All of the next 7 days already have an outfit planned.</p>}
      {plan && (
        <div className="space-y-3" aria-live="polite">
          <ol className="grid gap-2">
            {plan.map((d) => (
              <li key={d.date} className="flex items-center gap-3 rounded-xl border border-border p-2" data-testid="week-day">
                <span className="w-24 shrink-0 text-sm font-semibold">{weekday(d.date)}</span>
                {d.suggestion ? (
                  <>
                    <span className="flex gap-1">{d.suggestion.items.slice(0, 4).map((i) => <StorageImage key={i.id} bucket="wardrobe-images" path={i.image_url} alt={i.name} className="size-12 rounded-lg border border-border" />)}</span>
                    <span className="min-w-0 flex-1 truncate text-sm text-muted">{d.occasion ? `${titleCase(d.occasion)}: ` : ''}{d.suggestion.items.map((i) => i.name).join(', ')}</span>
                  </>
                ) : <span className="text-sm text-muted">{d.reason}</span>}
              </li>
            ))}
          </ol>
          {ready.length > 0 && <Button loading={saveAll.isPending} onClick={() => saveAll.mutate(ready)}>Save {ready.length} outfit{ready.length === 1 ? '' : 's'} to my planner</Button>}
        </div>
      )}
    </Card>
  )
}
