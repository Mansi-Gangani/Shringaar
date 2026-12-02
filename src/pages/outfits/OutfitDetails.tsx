import { CalendarPlus, Check, Pencil, SearchX, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { FavoriteButton } from '@/components/common/OutfitCard'
import { EmptyState, PageHeader, QueryView } from '@/components/common/states'
import { StorageImage } from '@/components/common/StorageImage'
import { EntryDialog } from '@/components/planner/EntryDialog'
import { Button } from '@/components/ui/button'
import { Badge, Card } from '@/components/ui/card'
import { Confirm } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/field'
import { ItemCard } from '@/components/wardrobe/ItemCard'
import { titleCase } from '@/constants/wardrobe'
import { useAction, useAllItems, useOutfit, useWearLogs } from '@/hooks/queries'
import { deleteOutfit } from '@/services/outfit.service'
import { deleteWearLog, markWorn } from '@/services/planner.service'
import type { OutfitWithItems } from '@/types'
import { formatDate, todayISO } from '@/utils/date'

function View({ outfit }: { outfit: OutfitWithItems }) {
  const navigate = useNavigate()
  const items = useAllItems()
  const logs = useWearLogs()
  const [date, setDate] = useState(todayISO())
  const [planning, setPlanning] = useState(false)
  const remove = useAction(deleteOutfit, { success: 'Outfit deleted', refresh: ['outfits', 'planner', 'wear'], onDone: () => navigate('/app/outfits', { replace: true }) })
  const wear = useAction((d: string) => markWorn(outfit.id, d), { success: 'Marked as worn', refresh: ['wear', 'items'] })
  const unlog = useAction(deleteWearLog, { success: 'Wear record removed', refresh: ['wear', 'items'] })
  const history = logs.data?.filter((l) => l.outfit_id === outfit.id) ?? []
  const mine = items.data?.filter((i) => outfit.items.some((p) => p.wardrobe_item_id === i.id)) ?? []
  const alreadyWorn = history.some((l) => l.worn_date === date)

  return (
    <>
      <PageHeader title={outfit.title} actions={<>
        <FavoriteButton outfit={outfit} />
        <Button asChild variant="outline"><Link to={`/app/outfits/${outfit.id}/edit`}><Pencil />Edit</Link></Button>
        <Button variant="outline" onClick={() => setPlanning(true)}><CalendarPlus />Plan</Button>
        <Confirm title="Delete this outfit?" description="Its planner entries are removed. Your wear history is kept." onConfirm={() => remove.mutate(outfit)}
          trigger={<Button variant="danger" loading={remove.isPending}><Trash2 />Delete</Button>} />
      </>} />
      <div className="grid gap-6 md:grid-cols-2">
        <StorageImage bucket="outfit-previews" path={outfit.preview_image_url} alt={`Preview of ${outfit.title}`}
          className={outfit.mode === 'mannequin' ? 'mx-auto aspect-[1/2] w-full max-w-xs rounded-2xl border border-border' : 'aspect-[4/5] w-full rounded-2xl border border-border'} />
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge>{outfit.mode === 'flatlay' ? 'Flat-lay' : 'Mannequin'}</Badge>
            {outfit.occasion && <Badge>{titleCase(outfit.occasion)}</Badge>}
            <Badge>Created {formatDate(outfit.created_at)}</Badge>
            <Badge>{outfit.items.length} item{outfit.items.length === 1 ? '' : 's'}</Badge>
          </div>
          {outfit.items.length === 0 && <p className="text-sm text-warning">The items in this outfit were deleted. Edit it to add new ones.</p>}
          <Card className="space-y-3">
            <h2 className="font-semibold">Mark as worn</h2>
            <div className="flex flex-wrap items-end gap-2">
              <Field label="Date worn" className="flex-1"><Input type="date" max={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
              <Button loading={wear.isPending} disabled={!date || date > todayISO() || alreadyWorn || !outfit.items.length} onClick={() => wear.mutate(date)}><Check />{alreadyWorn ? 'Already recorded' : 'Mark worn'}</Button>
            </div>
            <h3 className="pt-2 text-sm font-semibold">Wear history ({history.length})</h3>
            {history.length === 0 ? <p className="text-sm text-muted">Not worn yet.</p> : (
              <ul className="max-h-56 divide-y divide-border overflow-y-auto">
                {history.map((l) => (
                  <li key={l.id} className="flex items-center justify-between text-sm"><span>{formatDate(l.worn_date)}</span>
                    <Confirm title="Remove this wear record?" description="Wear counts will be adjusted." actionLabel="Remove" onConfirm={() => unlog.mutate(l.id)}
                      trigger={<Button variant="ghost" size="icon" aria-label={`Remove wear record for ${formatDate(l.worn_date)}`}><X /></Button>} /></li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
      {mine.length > 0 && <section className="mt-8"><h2 className="mb-3 text-lg font-semibold">Items in this outfit</h2><div className="grid grid-cols-2 gap-4 md:grid-cols-4">{mine.map((i) => <ItemCard key={i.id} item={i} />)}</div></section>}
      {planning && <EntryDialog outfits={[outfit]} initial={{ outfit_id: outfit.id, planned_date: todayISO(), note: '' }} onClose={() => setPlanning(false)} />}
    </>
  )
}
export function OutfitDetails() {
  const query = useOutfit(useParams().id!)
  return <QueryView query={query}>{(o) => o ? <View key={o.id} outfit={o} /> : <EmptyState icon={SearchX} title="Outfit not found" message="It may have been deleted." action={<Button asChild><Link to="/app/outfits">Saved outfits</Link></Button>} />}</QueryView>
}
