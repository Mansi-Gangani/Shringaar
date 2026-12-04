import type { Occasion } from '@/constants/wardrobe'
import { titleCase } from '@/constants/wardrobe'
import { saveOutfit } from '@/services/outfit.service'
import type { Recommendation } from '@/services/recommendation.service'
import { canvasToBlob } from '@/utils/image'
import { autoLayout } from './composition'
import { renderFlatlay } from './render'

/** Saves a suggestion as a flat-lay outfit and returns the new outfit id. */
export async function saveSuggestion(userId: string, { items, scheme }: Recommendation, occasion: Occasion | ''): Promise<string> {
  const placements = autoLayout(items)
  const canvas = await renderFlatlay(placements, new Map(items.map((i) => [i.id, i])), '#ffffff')
  return saveOutfit(userId, {
    id: null, title: `${titleCase(occasion || scheme)} look: ${items[0].name}`.slice(0, 80), mode: 'flatlay', occasion: occasion || null,
    background: '#ffffff', items: placements, preview: await canvasToBlob(canvas), previousPreview: null,
  })
}
