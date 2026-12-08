import { Link } from 'react-router'
import { StorageImage } from '@/components/common/StorageImage'
import { Swatch } from '@/components/ui/chips'
import { subcategoryLabel } from '@/constants/wardrobe'
import type { WardrobeItem } from '@/types'
import { cn } from '@/utils/cn'
import { primaryShade, secondaryShade } from '@/utils/color'

export function ItemCard({ item, view = 'grid' }: { item: WardrobeItem; view?: 'grid' | 'list' }) {
  const list = view === 'list'
  const primary = primaryShade(item), secondary = secondaryShade(item)
  return (
    <Link to={`/app/wardrobe/${item.id}`} className={cn('overflow-hidden rounded-2xl border border-border bg-card shadow-sm hover:border-accent', list ? 'flex items-center gap-3 p-2' : 'block')}>
      <StorageImage bucket="wardrobe-images" path={item.image_url} alt={item.name} className={list ? 'size-16 shrink-0 rounded-xl' : 'aspect-square w-full'} />
      <div className={cn('min-w-0 flex-1', !list && 'p-3')}>
        <h3 className="truncate text-sm font-semibold">{item.name}</h3>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
          <Swatch {...primaryShade(item)} className="size-3" />
          {secondary && <Swatch {...secondary} className="size-3" />}
          <span className="truncate">{primary.name} · {subcategoryLabel(item.category, item.subcategory)}</span>
        </p>
      </div>
      <p className={cn('text-xs text-muted', list ? 'pr-2' : 'px-3 pb-3')}>Worn {item.times_worn}×</p>
    </Link>
  )
}
