import { Search, Shirt } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '@/components/common/states'
import { StorageImage } from '@/components/common/StorageImage'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input, Select } from '@/components/ui/field'
import { CATEGORIES, CATEGORY_KEYS, subcategoryLabel, type Category } from '@/constants/wardrobe'
import type { WardrobeItem } from '@/types'
import { cn } from '@/utils/cn'

export function ItemPicker({ items, selectedIds, unavailable, onPick, title }: {
  items: WardrobeItem[]; title: string; selectedIds: Set<string>; onPick: (i: WardrobeItem) => void
  /** Returns why an item cannot be used, or null. */
  unavailable?: (i: WardrobeItem) => string | null
}) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<Category | ''>('')
  const shown = items.filter((i) => (!category || i.category === category) && i.name.toLowerCase().includes(search.trim().toLowerCase()))
  return (
    <Card className="flex min-w-0 flex-col gap-3 lg:max-h-[48rem]">
      <h2 className="font-semibold">{title}</h2>
      <div className="grid grid-cols-2 gap-2">
        <div className="relative"><Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted" aria-hidden />
          <Input type="search" aria-label="Search items" placeholder="Search" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <Select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value as Category | '')}>
          <option value="">All categories</option>{CATEGORY_KEYS.map((c) => <option key={c} value={c}>{CATEGORIES[c].label}</option>)}
        </Select>
      </div>
      {items.length === 0 ? <EmptyState icon={Shirt} title="No clothing yet" message="Add items to your wardrobe first." action={<Button asChild><Link to="/app/wardrobe/new">Add Clothing</Link></Button>} />
        : shown.length === 0 ? <p className="py-6 text-center text-sm text-muted">No items match.</p> : (
          <ul className="grid max-h-96 grid-cols-3 content-start gap-2 overflow-y-auto p-1 sm:grid-cols-4 lg:max-h-none lg:grid-cols-3">
            {shown.map((item) => {
              const reason = unavailable?.(item) ?? null
              const on = selectedIds.has(item.id)
              return (
                <li key={item.id}>
                  <button type="button" disabled={!!reason} aria-pressed={on} title={reason ?? item.name} onClick={() => onPick(item)}
                    className={cn('w-full overflow-hidden rounded-xl border text-left disabled:cursor-not-allowed', on ? 'border-accent ring-2 ring-accent' : 'border-border hover:border-accent')}>
                    <StorageImage bucket="wardrobe-images" path={item.image_url} alt="" className={cn('aspect-square w-full', reason && 'opacity-40')} />
                    <span className="block truncate px-1.5 py-1 text-xs font-medium">{item.name}</span>
                    <span className="block truncate px-1.5 pb-1 text-[11px] text-muted">{reason ?? subcategoryLabel(item.category, item.subcategory)}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
    </Card>
  )
}
