import { COLORS } from '@/constants/colors'
import { MANNEQUIN_BASE, MANNEQUIN_FRAME, SLOT_LAYER } from '@/constants/mannequin'
import { signedUrl } from '@/services/storage.service'
import type { Placement, WardrobeItem } from '@/types'
import { loadImage } from '@/utils/image'
import { CANVAS_RATIO, toPixels, type SlotSelection } from './composition'

const cache = new Map<string, Promise<HTMLImageElement>>()
function cached(key: string, url: () => Promise<string>) {
  let hit = cache.get(key)
  if (!hit) {
    hit = url().then(loadImage)
    cache.set(key, hit)
    hit.catch(() => cache.delete(key))
  }
  return hit
}
export const itemImage = (item: WardrobeItem) => cached(`w:${item.image_url}`, () => signedUrl('wardrobe-images', item.image_url))

/** Draws a flat-lay composition from its normalised placements. */
export async function renderFlatlay(placements: Placement[], items: Map<string, WardrobeItem>, background: string, width = 800): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas')
  canvas.width = width; canvas.height = width * CANVAS_RATIO
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = background
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  for (const p of [...placements].sort((a, b) => a.z_index - b.z_index)) {
    const item = items.get(p.wardrobe_item_id)
    if (!item) continue
    const img = await itemImage(item)
    const box = toPixels(p, width, img.naturalHeight / img.naturalWidth)
    ctx.save()
    ctx.translate(box.x, box.y)
    ctx.rotate((box.rotation * Math.PI) / 180)
    ctx.drawImage(img, -box.width / 2, -box.height / 2, box.width, box.height)
    ctx.restore()
  }
  return canvas
}

/** Colours a white template with the item's primary colour, keeping the line work. */
function tint(img: HTMLImageElement, hex: string): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = MANNEQUIN_FRAME.width; c.height = MANNEQUIN_FRAME.height
  const ctx = c.getContext('2d')!
  ctx.drawImage(img, 0, 0)
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = hex
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(img, 0, 0)
  return c
}

export async function renderMannequin(selection: SlotSelection, items: Map<string, WardrobeItem>, background: string): Promise<HTMLCanvasElement> {
  const layers = Object.entries(selection)
    .sort(([a], [b]) => SLOT_LAYER[a as keyof typeof SLOT_LAYER] - SLOT_LAYER[b as keyof typeof SLOT_LAYER])
    .map(([, id]) => items.get(id!))
    .filter((i): i is WardrobeItem => !!i?.mannequin_asset_url)
  const base = await cached('base', async () => MANNEQUIN_BASE)
  const drawn = await Promise.all(layers.map(async (item) => {
    const asset = item.mannequin_asset_url!
    if (asset.startsWith('builtin:')) {
      const img = await cached(asset, async () => `/mannequin/${asset.slice(8)}.png`)
      return tint(img, COLORS[item.primary_color].hex)
    }
    return cached(`m:${asset}`, () => signedUrl('mannequin-assets', asset))
  }))
  const canvas = document.createElement('canvas')
  canvas.width = MANNEQUIN_FRAME.width; canvas.height = MANNEQUIN_FRAME.height
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = background
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(base, 0, 0)
  for (const layer of drawn) ctx.drawImage(layer, 0, 0, canvas.width, canvas.height)
  return canvas
}
