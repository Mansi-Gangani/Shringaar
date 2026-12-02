import type { Category } from './wardrobe'

export const SLOTS = ['top', 'bottom', 'one_piece', 'outerwear', 'footwear', 'headwear', 'eyewear', 'neckwear', 'wrist', 'waist', 'bag'] as const
export type Slot = (typeof SLOTS)[number]

export const SLOT_LABELS: Record<Slot, string> = {
  top: 'Top', bottom: 'Bottom', one_piece: 'One-piece', outerwear: 'Outerwear', footwear: 'Footwear',
  headwear: 'Cap', eyewear: 'Eyewear', neckwear: 'Jewelry', wrist: 'Watch', waist: 'Belt', bag: 'Bag',
}
/** Draw order, back to front. */
export const SLOT_LAYER: Record<Slot, number> = {
  footwear: 10, bottom: 20, top: 30, one_piece: 31, waist: 35, neckwear: 38, outerwear: 40, wrist: 45, bag: 50, eyewear: 55, headwear: 60,
}
/** Every mannequin asset shares this frame, which fixes garment position and scale. */
export const MANNEQUIN_FRAME = { width: 600, height: 1200 } as const
export const MANNEQUIN_BASE = '/mannequin/base/mannequin.png'

export function slotFor(category: Category, subcategory: string): Slot {
  if (category === 'tops') return 'top'
  if (category === 'bottoms') return 'bottom'
  if (category === 'one-piece') return 'one_piece'
  if (category === 'outerwear') return 'outerwear'
  if (category === 'footwear') return 'footwear'
  const map: Record<string, Slot> = { bags: 'bag', watches: 'wrist', belts: 'waist', caps: 'headwear', jewelry: 'neckwear', sunglasses: 'eyewear' }
  return map[subcategory] ?? 'bag'
}

/** Built-in illustrated templates. Subcategories not listed (leggings, cardigans) need a custom PNG. */
export const BUILTIN_TEMPLATES: Record<string, string> = {
  't-shirts': 'tops/tee', shirts: 'tops/shirt', sweaters: 'tops/sweater', hoodies: 'tops/hoodie', 'tank-tops': 'tops/tank', 'crop-tops': 'tops/crop',
  jeans: 'bottoms/jeans', trousers: 'bottoms/trousers', shorts: 'bottoms/shorts', skirts: 'bottoms/skirt', joggers: 'bottoms/joggers',
  dresses: 'one_piece/dress', jumpsuits: 'one_piece/jumpsuit', rompers: 'one_piece/romper',
  jackets: 'outerwear/jacket', coats: 'outerwear/coat', blazers: 'outerwear/blazer',
  sneakers: 'footwear/sneakers', boots: 'footwear/boots', sandals: 'footwear/sandals', 'formal-shoes': 'footwear/formal', flats: 'footwear/flats',
  bags: 'accessories/bag', watches: 'accessories/watch', belts: 'accessories/belt', caps: 'accessories/cap', jewelry: 'accessories/jewelry', sunglasses: 'accessories/sunglasses',
}
