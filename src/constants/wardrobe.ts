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

export const OCCASIONS = ['casual', 'formal', 'office', 'party', 'travel', 'college', 'festive', 'sports', 'everyday'] as const
export type Occasion = (typeof OCCASIONS)[number]
export const SEASONS = ['spring', 'summer', 'monsoon', 'autumn', 'winter'] as const
export type Season = (typeof SEASONS)[number]

export const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const PAGE_SIZE = 24
