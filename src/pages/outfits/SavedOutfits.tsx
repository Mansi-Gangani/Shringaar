import { Heart, Images, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { OutfitCard } from '@/components/common/OutfitCard'
import { EmptyState, GridSkeleton, PageHeader, QueryView } from '@/components/common/states'
import { Button } from '@/components/ui/button'
import { Input, Select } from '@/components/ui/field'
import { OCCASIONS, PAGE_SIZE, titleCase } from '@/constants/wardrobe'
import { useOutfits } from '@/hooks/queries'
import { cn } from '@/utils/cn'

export function SavedOutfits() {
  const query = useOutfits()
  const [params] = useSearchParams()
  const [search, setSearch] = useState('')
  const [occasion, setOccasion] = useState('')
  const [mode, setMode] = useState('')
  const [sort, setSort] = useState('newest')
  const [favorites, setFavorites] = useState(params.get('favorites') === '1')
  const [limit, setLimit] = useState(PAGE_SIZE)
  return (
    <>
      <PageHeader title="Saved Outfits" actions={<Button asChild><Link to="/app/studio"><Plus />Create Outfit</Link></Button>} />
      <div className="mb-5 flex flex-wrap gap-2">
        <div className="relative min-w-52 flex-1"><Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted" aria-hidden />
          <Input type="search" aria-label="Search outfits" placeholder="Search by title" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <Select aria-label="Filter by occasion" className="w-auto" value={occasion} onChange={(e) => setOccasion(e.target.value)}><option value="">All occasions</option>{OCCASIONS.map((o) => <option key={o} value={o}>{titleCase(o)}</option>)}</Select>
        <Select aria-label="Filter by editor mode" className="w-auto" value={mode} onChange={(e) => setMode(e.target.value)}><option value="">All modes</option><option value="flatlay">Flat-lay</option><option value="mannequin">Mannequin</option></Select>
        <Select aria-label="Sort outfits" className="w-auto" value={sort} onChange={(e) => setSort(e.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></Select>
        <Button variant="outline" aria-pressed={favorites} className={cn(favorites && 'border-accent bg-accent-soft')} onClick={() => setFavorites(!favorites)}><Heart />Favourites</Button>
      </div>
      <QueryView query={query} loading={<GridSkeleton />}>{(all) => {
        const shown = all.filter((o) => (!occasion || o.occasion === occasion) && (!mode || o.mode === mode) && (!favorites || o.is_favorite) && o.title.toLowerCase().includes(search.trim().toLowerCase()))
        if (sort === 'oldest') shown.reverse()
        if (!all.length) return <EmptyState icon={Images} title="No outfits yet" message="Create your first look in the Outfit Studio." action={<Button asChild><Link to="/app/studio">Open Studio</Link></Button>} />
        if (!shown.length) return <EmptyState icon={Search} title="No matching outfits" message="Adjust your search or filters." />
        return (
          <>
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">{shown.slice(0, limit).map((o) => <li key={o.id}><OutfitCard outfit={o} /></li>)}</ul>
            {shown.length > limit && <div className="mt-6 text-center"><Button variant="outline" onClick={() => setLimit(limit + PAGE_SIZE)}>Load more</Button></div>}
          </>
        )
      }}</QueryView>
    </>
  )
}
