export const CATEGORIES = {
  tops: { label: 'Tops', subs: { 't-shirts': 'T-Shirts', shirts: 'Shirts', sweaters: 'Sweaters', hoodies: 'Hoodies', 'tank-tops': 'Tank Tops', 'crop-tops': 'Crop Tops' } },
  bottoms: { label: 'Bottoms', subs: { jeans: 'Jeans', trousers: 'Trousers', shorts: 'Shorts', skirts: 'Skirts', joggers: 'Joggers', leggings: 'Leggings' } },
  'one-piece': { label: 'One-Piece', subs: { dresses: 'Dresses', jumpsuits: 'Jumpsuits', rompers: 'Rompers' } },
  outerwear: { label: 'Outerwear', subs: { jackets: 'Jackets', coats: 'Coats', blazers: 'Blazers', cardigans: 'Cardigans' } },
  footwear: { label: 'Footwear', subs: { sneakers: 'Sneakers', boots: 'Boots', sandals: 'Sandals', 'formal-shoes': 'Formal Shoes', flats: 'Flats' } },
  accessories: { label: 'Accessories', subs: { bags: 'Bags', watches: 'Watches', belts: 'Belts', caps: 'Caps', jewelry: 'Jewelry', sunglasses: 'Sunglasses' } },
} as const

export type Category = keyof typeof CATEGORIES
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[]
export const subcategoriesOf = (c: Category): [string, string][] => Object.entries(CATEGORIES[c].subs)
export const subcategoryLabel = (c: Category, s: string) => (CATEGORIES[c].subs as Record<string, string>)[s] ?? s

/** Optional personal setting that only changes ordering; nothing is ever hidden because of it. */
export const STYLE_CATEGORIES = [['female', 'Womenswear'], ['male', 'Menswear'], ['any', 'No preference']] as const
/** Subcategories that are traditionally sold in one section. Everything else is shared. */
const LEANS: Record<string, 'male' | 'female'> = {
  'crop-tops': 'female', skirts: 'female', dresses: 'female', rompers: 'female', jumpsuits: 'female', flats: 'female', jewelry: 'female',
}
export const leaning = (subcategory: string) => LEANS[subcategory]
/** Puts subcategories that match the chosen section first. Returns [suggested, others]; with no preference, all are "suggested". */
export function splitSubcategories(entries: [string, string][], style: 'male' | 'female' | 'any' | null | undefined): [[string, string][], [string, string][]] {
  if (style !== 'male' && style !== 'female') return [entries, []]
  const other = style === 'male' ? 'female' : 'male'
  return [entries.filter(([v]) => LEANS[v] !== other), entries.filter(([v]) => LEANS[v] === other)]
}

export const OCCASIONS = ['casual', 'formal', 'office', 'party', 'travel', 'college', 'festive', 'sports', 'everyday'] as const
export type Occasion = (typeof OCCASIONS)[number]
export const SEASONS = ['spring', 'summer', 'monsoon', 'autumn', 'winter'] as const
export type Season = (typeof SEASONS)[number]

export const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const PAGE_SIZE = 24
