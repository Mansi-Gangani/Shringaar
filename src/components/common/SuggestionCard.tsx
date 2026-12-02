import { Check, Save } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { StorageImage } from '@/components/common/StorageImage'
import { Button } from '@/components/ui/button'
import { Badge, Card } from '@/components/ui/card'
import { Swatch } from '@/components/ui/chips'
import { COLORS } from '@/constants/colors'
import { titleCase, type Occasion } from '@/constants/wardrobe'
import { autoLayout } from '@/features/outfit-studio/composition'
import { renderFlatlay } from '@/features/outfit-studio/render'
import { useAction } from '@/hooks/queries'
import { saveOutfit } from '@/services/outfit.service'
import type { Recommendation } from '@/services/recommendation.service'
import { useUserId } from '@/store/auth.store'
import { canvasToBlob } from '@/utils/image'

export function SuggestionCard({ suggestion, occasion }: { suggestion: Recommendation; occasion: Occasion | '' }) {
  const uid = useUserId()
  const [savedId, setSavedId] = useState<string | null>(null)
  const { items, scheme } = suggestion
  const save = useAction(async () => {
    const placements = autoLayout(items)
    const canvas = await renderFlatlay(placements, new Map(items.map((i) => [i.id, i])), '#ffffff')
    return saveOutfit(uid, {
      id: null, title: `${titleCase(occasion || scheme)} look: ${items[0].name}`.slice(0, 80), mode: 'flatlay', occasion: occasion || null,
      background: '#ffffff', items: placements, preview: await canvasToBlob(canvas), previousPreview: null,
    })
  }, { success: 'Outfit saved', refresh: ['outfits'], onDone: setSavedId })
  const colors = [...new Set(items.map((i) => i.primary_color))]
  return (
    <Card className="flex flex-col gap-3" data-testid="suggestion">
      <ul className="grid grid-cols-3 gap-2">
        {items.map((i) => (
          <li key={i.id}><Link to={`/app/wardrobe/${i.id}`} className="block"><StorageImage bucket="wardrobe-images" path={i.image_url} alt={i.name} className="aspect-square w-full rounded-xl border border-border" /><span className="mt-1 block truncate text-xs">{i.name}</span></Link></li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <Badge>{titleCase(scheme)}</Badge><Badge>{occasion ? titleCase(occasion) : 'Any occasion'}</Badge>
        <span className="flex items-center gap-1">{colors.map((c) => <Swatch key={c} color={c} />)}</span>
        <span className="text-xs text-muted">{colors.map((c) => COLORS[c].label).join(' + ')}</span>
      </div>
      <p className="flex-1 text-sm text-muted">{suggestion.explanation}</p>
      {savedId ? <Button asChild variant="outline"><Link to={`/app/outfits/${savedId}`}><Check />Saved: view outfit</Link></Button>
        : <Button loading={save.isPending} onClick={() => save.mutate(undefined)}><Save />Save Outfit</Button>}
    </Card>
  )
}
