import { LayoutGrid, List, Plus, Search, Shirt, SlidersHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { EmptyState, ErrorState, GridSkeleton, PageHeader } from '@/components/common/states'
import { Button } from '@/components/ui/button'
import { Field, Input, Select } from '@/components/ui/field'
import { ItemCard } from '@/components/wardrobe/ItemCard'
import { COLORS, COLOR_KEYS } from '@/constants/colors'
import { CATEGORIES, CATEGORY_KEYS, OCCASIONS, SEASONS, splitSubcategories, subcategoriesOf, titleCase } from '@/constants/wardrobe'
import { useItemPages, useProfile } from '@/hooks/queries'
import type { WardrobeFilters } from '@/services/wardrobe.service'
import { DEFAULT_FILTERS, useWardrobeUi } from '@/store/wardrobe.store'
import { cn } from '@/utils/cn'

export function Wardrobe() {
  const { filters, view, setFilters, reset, setView } = useWardrobeUi()
  const [search, setSearch] = useState(filters.search)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => search !== useWardrobeUi.getState().filters.search && setFilters({ search }), 300)
    return () => clearTimeout(t)
  }, [search, setFilters])
  const profile = useProfile()
  const query = useItemPages(filters)
  const items = query.data?.pages.flatMap((p) => p.items) ?? []
  const total = query.data?.pages[0]?.total ?? 0
  const filtered = (Object.keys(DEFAULT_FILTERS) as (keyof WardrobeFilters)[]).some((k) => k !== 'sort' && filters[k] !== '')

  const select = (label: string, key: keyof WardrobeFilters, options: [string, string][], disabled = false) => (
    <Field label={label}>
      <Select value={filters[key]} disabled={disabled} onChange={(e) => setFilters({ [key]: e.target.value } as Partial<WardrobeFilters>)}>
        <option value="">All</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </Select>
    </Field>
  )

  return (
    <>
      <PageHeader title="My Wardrobe" description={query.data ? `${total} item${total === 1 ? '' : 's'}${filtered ? ' match your filters' : ''}` : undefined}
        actions={<Button asChild><Link to="/app/wardrobe/new"><Plus />Add Clothing</Link></Button>} />
      <div className="mb-5 space-y-3">
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-52 flex-1">
            <Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted" aria-hidden />
            <Input type="search" aria-label="Search wardrobe" placeholder="Search by name or description" className="pl-9" value={search} maxLength={80} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select aria-label="Sort by" className="w-auto" value={filters.sort} onChange={(e) => setFilters({ sort: e.target.value as WardrobeFilters['sort'] })}>
            <option value="newest">Recently added</option><option value="oldest">Oldest first</option>
            <option value="most-worn">Most worn</option><option value="least-worn">Least worn</option><option value="name">Name A–Z</option>
          </Select>
          <Button variant="outline" aria-expanded={open} aria-controls="filters" onClick={() => setOpen(!open)}><SlidersHorizontal />Filters</Button>
          <div role="group" aria-label="View" className="flex gap-1">
            {([['grid', LayoutGrid], ['list', List]] as const).map(([v, Icon]) => (
              <Button key={v} size="icon" variant="outline" aria-label={`${v} view`} aria-pressed={view === v} className={cn('size-11', view === v && 'border-accent bg-accent-soft')} onClick={() => setView(v)}><Icon /></Button>
            ))}
          </div>
        </div>
        {open && (
          <div id="filters" className="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-card p-4 md:grid-cols-5">
            {select('Category', 'category', CATEGORY_KEYS.map((c) => [c, CATEGORIES[c].label]))}
            {select('Subcategory', 'subcategory', filters.category ? (([a, b]) => [...a, ...b])(splitSubcategories(subcategoriesOf(filters.category), profile.data?.style_category)) : [], !filters.category)}
            {select('Colour', 'color', COLOR_KEYS.map((c) => [c, COLORS[c].label]))}
            {select('Occasion', 'occasion', OCCASIONS.map((o) => [o, titleCase(o)]))}
            {select('Season', 'season', SEASONS.map((s) => [s, titleCase(s)]))}
          </div>
        )}
        {filtered && <Button variant="ghost" size="sm" onClick={() => { reset(); setSearch('') }}>Clear filters</Button>}
      </div>
      {query.isError && !query.data ? <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        : !query.data ? <GridSkeleton />
        : items.length === 0 ? (
          filtered ? <EmptyState icon={Search} title="No matching items" message="Try a different search or clear some filters." />
            : <EmptyState icon={Shirt} title="Your wardrobe is empty" message="Add your first piece to start building outfits." action={<Button asChild><Link to="/app/wardrobe/new">Add Clothing</Link></Button>} />
        ) : (
          <>
            <ul className={view === 'grid' ? 'grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4' : 'space-y-2'}>
              {items.map((i) => <li key={i.id}><ItemCard item={i} view={view} /></li>)}
            </ul>
            {query.hasNextPage && <div className="mt-6 text-center"><Button variant="outline" loading={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>Load more</Button></div>}
          </>
        )}
    </>
  )
}
