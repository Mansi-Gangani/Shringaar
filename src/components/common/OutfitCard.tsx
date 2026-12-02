import { Heart } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '@/components/ui/card'
import { titleCase } from '@/constants/wardrobe'
import { useAction } from '@/hooks/queries'
import { setFavorite } from '@/services/outfit.service'
import type { Outfit } from '@/types'
import { cn } from '@/utils/cn'
import { StorageImage } from './StorageImage'

export function FavoriteButton({ outfit, className }: { outfit: Outfit; className?: string }) {
  const toggle = useAction(() => setFavorite(outfit.id, !outfit.is_favorite), { refresh: ['outfits'] })
  return (
    <button type="button" aria-pressed={outfit.is_favorite} disabled={toggle.isPending} onClick={() => toggle.mutate(undefined)}
      aria-label={outfit.is_favorite ? `Remove ${outfit.title} from favourites` : `Add ${outfit.title} to favourites`}
      className={cn('grid size-10 place-items-center rounded-full border border-border bg-card/95 hover:bg-input disabled:opacity-50', className)}>
      <Heart className={cn('size-4', outfit.is_favorite && 'fill-accent text-accent')} aria-hidden />
    </button>
  )
}
export function OutfitCard({ outfit }: { outfit: Outfit }) {
  return (
    <article className="group relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm hover:border-accent">
      <Link to={`/app/outfits/${outfit.id}`} className="block">
        <StorageImage bucket="outfit-previews" path={outfit.preview_image_url} alt={`Preview of ${outfit.title}`} className="aspect-[4/5] w-full" />
        <div className="space-y-1.5 p-3">
          <h3 className="truncate text-sm font-semibold">{outfit.title}</h3>
          <div className="flex flex-wrap gap-1">
            <Badge>{outfit.mode === 'flatlay' ? 'Flat-lay' : 'Mannequin'}</Badge>
            {outfit.occasion && <Badge>{titleCase(outfit.occasion)}</Badge>}
          </div>
        </div>
      </Link>
      <FavoriteButton outfit={outfit} className="absolute top-2 right-2" />
    </article>
  )
}
