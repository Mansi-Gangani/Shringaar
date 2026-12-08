/* Pure composition logic. All geometry is normalised to the canvas, so a saved outfit
   keeps its layout on any screen size. */
import { SLOT_LAYER, slotFor, type Slot } from '@/constants/mannequin'
import { roleOf, type Role } from '@/constants/wardrobe'
import type { Placement, WardrobeItem } from '@/types'

export const CANVAS_RATIO = 5 / 4 // height / width
export const MAX_ITEMS = 20
export const BACKGROUNDS = ['#ffffff', '#f7e7ce', '#fbf6ee', '#e7e0d5', '#dfe7ee', '#e5ece0', '#f2dfe2', '#1f3a56', '#242321']

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo))
export function clampPlacement(p: Placement): Placement {
  let rotation = p.rotation % 360
  if (rotation > 180) rotation -= 360
  if (rotation < -180) rotation += 360
  return { ...p, position_x: clamp(p.position_x, 0, 1), position_y: clamp(p.position_y, 0, 1), scale: clamp(p.scale, 0.08, 1.5), rotation }
}
export interface Box { x: number; y: number; width: number; height: number; rotation: number }
/** Normalised placement → pixel box (x/y is the centre). */
export function toPixels(p: Placement, canvasWidth: number, aspect: number): Box {
  const width = p.scale * canvasWidth
  return { x: p.position_x * canvasWidth, y: p.position_y * canvasWidth * CANVAS_RATIO, width, height: width * aspect, rotation: p.rotation }
}
export function fromPixels(p: Placement, box: Pick<Box, 'x' | 'y' | 'width' | 'rotation'>, canvasWidth: number): Placement {
  return clampPlacement({ ...p, position_x: box.x / canvasWidth, position_y: box.y / (canvasWidth * CANVAS_RATIO), scale: box.width / canvasWidth, rotation: box.rotation })
}
/** Re-numbers z_index 0..n-1 following array order (back to front). */
export const reindex = (items: Placement[]) => items.map((p, z_index) => ({ ...p, z_index }))
export function addPlacement(items: Placement[], wardrobeItemId: string): Placement[] {
  if (items.length >= MAX_ITEMS) return items
  const offset = (items.length % 5) * 0.05
  return reindex([...items, { wardrobe_item_id: wardrobeItemId, slot: null, position_x: 0.4 + offset, position_y: 0.4 + offset, scale: 0.42, rotation: 0, z_index: 0 }])
}
export function moveLayer(items: Placement[], index: number, direction: 1 | -1): Placement[] {
  const to = index + direction
  if (index < 0 || to < 0 || to >= items.length) return items
  const next = [...items]
  ;[next[index], next[to]] = [next[to], next[index]]
  return reindex(next)
}

/* Mannequin slots */
export type SlotSelection = Partial<Record<Slot, string>>
export function equip(selection: SlotSelection, item: WardrobeItem): SlotSelection {
  const slot = slotFor(item.category, item.subcategory)
  const next: SlotSelection = { ...selection, [slot]: item.id }
  if (slot === 'one_piece') { delete next.top; delete next.bottom }
  if (slot === 'top' || slot === 'bottom') delete next.one_piece
  return next
}
export const selectionToPlacements = (s: SlotSelection): Placement[] =>
  (Object.entries(s) as [Slot, string][]).map(([slot, wardrobe_item_id]) => ({
    wardrobe_item_id, slot, position_x: 0.5, position_y: 0.5, scale: 1, rotation: 0, z_index: SLOT_LAYER[slot],
  }))
export const placementsToSelection = (items: Placement[]): SlotSelection =>
  Object.fromEntries(items.filter((i) => i.slot).map((i) => [i.slot, i.wardrobe_item_id]))

/** Starting layout for suggestions saved without opening the editor. */
export function autoLayout(items: WardrobeItem[]): Placement[] {
  const spots: Record<Role, [number, number, number]> = {
    outerwear: [0.73, 0.27, 0.42], top: [0.32, 0.27, 0.46], bottom: [0.36, 0.69, 0.42],
    'one-piece': [0.35, 0.46, 0.55], footwear: [0.74, 0.77, 0.36], accessory: [0.76, 0.54, 0.26],
  }
  return reindex(items.map((i) => {
    const [position_x, position_y, scale] = spots[roleOf(i.category, i.subcategory)]
    return { wardrobe_item_id: i.id, slot: null, position_x, position_y, scale, rotation: 0, z_index: 0 }
  }))
}
