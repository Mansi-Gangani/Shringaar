import { Pencil, Shirt, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { OutfitCard } from '@/components/common/OutfitCard'
import { EmptyState, PageHeader, QueryView } from '@/components/common/states'
import { StorageImage } from '@/components/common/StorageImage'
import { Button } from '@/components/ui/button'
import { Badge, Card } from '@/components/ui/card'
import { Swatch } from '@/components/ui/chips'
import { Confirm } from '@/components/ui/dialog'
import { CATEGORIES, subcategoryLabel, titleCase } from '@/constants/wardrobe'
import { useAction, useItem, useOutfits } from '@/hooks/queries'
import { deleteItem } from '@/services/wardrobe.service'
import { formatDate } from '@/utils/date'
import { primaryShade, secondaryShade } from '@/utils/color'

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex flex-wrap justify-between gap-2 border-b border-border py-2.5 text-sm last:border-0"><dt className="text-muted">{label}</dt><dd className="flex flex-wrap items-center justify-end gap-1.5">{children}</dd></div>
)

export function ItemDetails() {
  const id = useParams().id!
  const query = useItem(id)
  const outfits = useOutfits()
  const navigate = useNavigate()
  const remove = useAction(deleteItem, { success: 'Item deleted', refresh: ['items', 'outfits', 'wear'], onDone: () => navigate('/app/wardrobe', { replace: true }) })
  const usedIn = outfits.data?.filter((o) => o.items.some((i) => i.wardrobe_item_id === id)) ?? []

  return (
    <QueryView query={query}>{(item) => !item ? <EmptyState icon={Shirt} title="Item not found" message="It may have been deleted." action={<Button asChild><Link to="/app/wardrobe">Back to wardrobe</Link></Button>} /> : (
      <>
        <PageHeader title={item.name} actions={
          <>
            <Button asChild variant="outline"><Link to={`/app/wardrobe/${item.id}/edit`}><Pencil />Edit</Link></Button>
            <Confirm title="Delete this item?" description={usedIn.length ? `It will also be removed from ${usedIn.length} saved outfit(s). This cannot be undone.` : 'This cannot be undone.'}
              onConfirm={() => remove.mutate(item)} trigger={<Button variant="danger" loading={remove.isPending}><Trash2 />Delete</Button>} />
          </>
        } />
        <div className="grid gap-6 md:grid-cols-2">
          <StorageImage bucket="wardrobe-images" path={item.image_url} alt={item.name} className="aspect-square w-full rounded-2xl border border-border" />
          <Card className="self-start">
            <dl>
              <Row label="Category">{CATEGORIES[item.category].label} · {subcategoryLabel(item.category, item.subcategory)}</Row>
              <Row label="Colours">{[primaryShade(item), secondaryShade(item)].map((c) => c && <span key={c.hex} className="flex items-center gap-1.5"><Swatch {...c} />{c.name} <span className="text-xs text-muted">{c.hex}</span></span>)}</Row>
              <Row label="Occasions">{item.occasions.length ? item.occasions.map((o) => <Badge key={o}>{titleCase(o)}</Badge>) : 'None tagged'}</Row>
              <Row label="Seasons">{item.seasons.length ? item.seasons.map((s) => <Badge key={s}>{titleCase(s)}</Badge>) : 'All seasons'}</Row>
              {item.variant && <Row label="Type or cut">{item.variant}</Row>}
              {item.fabric && <Row label="Fabric">{item.fabric}</Row>}
              {item.craft && <Row label="Weave or craft">{item.craft}</Row>}
              {item.fit && <Row label="Fit">{item.fit}</Row>}
              {item.pattern && <Row label="Pattern">{item.pattern}</Row>}
              {item.style_tags.length > 0 && <Row label="Style">{item.style_tags.map((s) => <Badge key={s}>{s}</Badge>)}</Row>}
              <Row label="Times worn">{item.times_worn}</Row>
              <Row label="Mannequin">{!item.mannequin_asset_url ? 'No compatible asset' : item.mannequin_asset_url.startsWith('builtin:') ? 'Generic template' : 'Custom PNG'}</Row>
              <Row label="Added">{formatDate(item.created_at)}</Row>
            </dl>
            {item.description && <p className="mt-3 text-sm break-words whitespace-pre-line">{item.description}</p>}
          </Card>
        </div>
        {usedIn.length > 0 && (
          <section className="mt-8"><h2 className="mb-3 text-lg font-semibold">Used in outfits</h2>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{usedIn.map((o) => <OutfitCard key={o.id} outfit={o} />)}</div>
          </section>
        )}
      </>
    )}</QueryView>
  )
}
