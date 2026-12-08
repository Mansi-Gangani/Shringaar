import { CalendarDays, Check, ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { EmptyState, ErrorState, PageHeader, PageLoader } from '@/components/common/states'
import { StorageImage } from '@/components/common/StorageImage'
import { EntryDialog } from '@/components/planner/EntryDialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Confirm } from '@/components/ui/dialog'
import { useAction, useOutfits, usePlanner, useWearLogs } from '@/hooks/queries'
import { deleteEntry, markWorn, type EntryInput } from '@/services/planner.service'
import { usePlannerUi } from '@/store/planner.store'
import type { OutfitWithItems, PlannerEntry } from '@/types'
import { cn } from '@/utils/cn'
import { addDays, addMonths, formatDate, fromISODate, monthGrid, todayISO, weekDays } from '@/utils/date'

function DayCard({ day, entry, outfit, worn, onEdit }: { day: string; entry?: PlannerEntry; outfit?: OutfitWithItems; worn: boolean; onEdit: (v: EntryInput) => void }) {
  const remove = useAction(deleteEntry, { success: 'Removed from planner', refresh: ['planner'] })
  const wear = useAction(() => markWorn(entry!.outfit_id, day), { success: 'Marked as worn', refresh: ['wear', 'items'] })
  const today = todayISO()
  return (
    <Card className={cn('flex min-w-0 flex-col gap-3 !p-3', day === today && 'border-accent ring-1 ring-accent')} data-day={day}>
      <h2 className="flex items-baseline justify-between text-sm font-semibold"><span>{formatDate(day, { weekday: 'long' })}</span><span className="font-normal text-muted">{formatDate(day, { day: 'numeric', month: 'short' })}</span></h2>
      {entry && outfit ? (
        <>
          <Link to={`/app/outfits/${outfit.id}`} className="flex gap-3">
            <StorageImage bucket="outfit-previews" path={outfit.preview_image_url} alt="" className="size-20 shrink-0 rounded-xl border border-border" />
            <span className="min-w-0"><span className="block truncate text-sm font-medium">{outfit.title}</span>{entry.note && <span className="mt-1 line-clamp-3 text-xs break-words text-muted">{entry.note}</span>}</span>
          </Link>
          <div className="mt-auto flex flex-wrap gap-1">
            {worn ? <span className="inline-flex h-10 items-center gap-1 text-sm font-semibold text-success"><Check className="size-4" aria-hidden />Worn</span>
              : <Button size="sm" className="h-10" disabled={day > today || !outfit.items.length} title={day > today ? 'You can mark it on or after the day' : undefined} loading={wear.isPending} onClick={() => wear.mutate(undefined)}>Mark worn</Button>}
            <Button variant="ghost" size="icon" className="ml-auto" aria-label={`Edit plan for ${formatDate(day)}`} onClick={() => onEdit({ id: entry.id, outfit_id: entry.outfit_id, planned_date: day, note: entry.note ?? '' })}><Pencil /></Button>
            <Confirm title="Remove this plan?" description="The outfit itself is not deleted." actionLabel="Remove" onConfirm={() => remove.mutate(entry.id)}
              trigger={<Button variant="ghost" size="icon" aria-label={`Remove plan for ${formatDate(day)}`}><Trash2 /></Button>} />
          </div>
        </>
      ) : <Button variant="outline" className="h-20 border-dashed" onClick={() => onEdit({ outfit_id: '', planned_date: day, note: '' })} aria-label={`Plan an outfit for ${formatDate(day)}`}><Plus />Add outfit</Button>}
    </Card>
  )
}

export function Planner() {
  const { anchor, view, set } = usePlannerUi()
  const days = view === 'week' ? weekDays(anchor) : monthGrid(anchor)
  const entries = usePlanner(days[0], days[days.length - 1])
  const outfits = useOutfits()
  const logs = useWearLogs()
  const [editing, setEditing] = useState<EntryInput | null>(null)
  const shift = (n: 1 | -1) => set({ anchor: view === 'week' ? addDays(anchor, 7 * n) : addMonths(anchor, n) })
  const entryFor = (d: string) => entries.data?.find((e) => e.planned_date === d)
  const outfitFor = (e?: PlannerEntry) => outfits.data?.find((o) => o.id === e?.outfit_id)
  const title = view === 'week' ? `${formatDate(days[0], { day: 'numeric', month: 'short' })} – ${formatDate(days[6])}` : formatDate(anchor, { month: 'long', year: 'numeric' })
  const error = entries.error ?? outfits.error ?? logs.error

  return (
    <>
      <PageHeader title="Outfit Planner" description="One outfit per day, Monday to Sunday." actions={
        <div role="group" aria-label="Planner view" className="flex gap-1">{(['week', 'month'] as const).map((v) => <Button key={v} size="sm" variant="outline" aria-pressed={view === v} className={cn(view === v && 'border-accent bg-accent-soft')} onClick={() => set({ view: v })}>{v === 'week' ? 'Week' : 'Month'}</Button>)}</div>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button variant="outline" size="icon" aria-label={`Previous ${view}`} onClick={() => shift(-1)}><ChevronLeft /></Button>
        <p className="min-w-44 text-center font-semibold" aria-live="polite">{title}</p>
        <Button variant="outline" size="icon" aria-label={`Next ${view}`} onClick={() => shift(1)}><ChevronRight /></Button>
        <Button variant="ghost" size="sm" onClick={() => set({ anchor: todayISO() })}>Today</Button>
      </div>
      {error && (!entries.data || !outfits.data) ? <ErrorState error={error} onRetry={() => { void entries.refetch(); void outfits.refetch(); void logs.refetch() }} />
        : !entries.data || !outfits.data ? <PageLoader />
        : outfits.data.length === 0 ? <EmptyState icon={CalendarDays} title="Save an outfit first" message="The planner schedules your saved outfits." action={<Button asChild><Link to="/app/studio">Open Studio</Link></Button>} />
        : view === 'week' ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {days.map((d) => { const e = entryFor(d); return <DayCard key={d} day={d} entry={e} outfit={outfitFor(e)} worn={!!e && !!logs.data?.some((l) => l.outfit_id === e.outfit_id && l.worn_date === d)} onEdit={setEditing} /> })}
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-1">
            {days.slice(0, 7).map((d) => <p key={d} className="py-1 text-center text-xs font-semibold text-muted">{formatDate(d, { weekday: 'short' })}</p>)}
            {days.map((d) => {
              const o = outfitFor(entryFor(d))
              return (
                <button key={d} type="button" onClick={() => set({ view: 'week', anchor: d })} aria-label={`${formatDate(d)}${o ? `: ${o.title}` : ', nothing planned'}. Open week`}
                  className={cn('flex aspect-square min-w-0 flex-col items-start overflow-hidden rounded-lg border border-border bg-card p-1 text-left text-xs hover:border-accent sm:aspect-[4/3] sm:p-2', fromISODate(d).getMonth() !== fromISODate(anchor).getMonth() && 'opacity-50', d === todayISO() && 'border-accent ring-1 ring-accent')}>
                  <span className="font-semibold">{fromISODate(d).getDate()}</span>
                  {o && <><span className="mt-auto size-2 rounded-full bg-accent sm:hidden" /><span className="mt-1 hidden w-full truncate rounded bg-accent-soft px-1 py-0.5 sm:block">{o.title}</span></>}
                </button>
              )
            })}
          </div>
        )}
      {editing && outfits.data && <EntryDialog outfits={outfits.data} initial={editing} onClose={() => setEditing(null)} />}
    </>
  )
}
