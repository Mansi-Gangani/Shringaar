export const CATEGORIES = {
  tops: { label: 'Tops', subs: {
    't-shirts': 'T-Shirts', polos: 'Polos', henleys: 'Henleys', shirts: 'Shirts', blouses: 'Blouses', sweaters: 'Sweaters', turtlenecks: 'Turtlenecks', hoodies: 'Hoodies',
    sweatshirts: 'Sweatshirts', 'tank-tops': 'Tank Tops', 'crop-tops': 'Crop Tops', camisoles: 'Camisoles', 'tube-tops': 'Tube Tops', 'halter-tops': 'Halter Tops',
    bodysuits: 'Bodysuits', corsets: 'Corsets', tunics: 'Tunics', 'thermal-tops': 'Thermal Tops',
  } },
  bottoms: { label: 'Bottoms', subs: {
    jeans: 'Jeans', trousers: 'Trousers', chinos: 'Chinos', 'cargo-pants': 'Cargo Pants', shorts: 'Shorts', 'bermuda-shorts': 'Bermuda Shorts', joggers: 'Joggers',
    'track-pants': 'Track Pants', sweatpants: 'Sweatpants', leggings: 'Leggings', dungarees: 'Dungarees', skirts: 'Skirts', skorts: 'Skorts', culottes: 'Culottes', capris: 'Capris', jeggings: 'Jeggings',
  } },
  'one-piece': { label: 'One-Piece & Sets', subs: {
    dresses: 'Dresses', jumpsuits: 'Jumpsuits', rompers: 'Rompers', playsuits: 'Playsuits', overalls: 'Overalls', pinafores: 'Pinafores', gowns: 'Gowns', kaftans: 'Kaftans',
    'co-ord-sets': 'Co-ord Sets', 'pyjama-sets': 'Pyjama Sets', tuxedos: 'Tuxedos', 'two-piece-suits': 'Two-Piece Suits', 'three-piece-suits': 'Three-Piece Suits',
  } },
  outerwear: { label: 'Outerwear', subs: {
    jackets: 'Jackets', coats: 'Coats', blazers: 'Blazers', cardigans: 'Cardigans', gilets: 'Gilets', waistcoats: 'Waistcoats', raincoats: 'Raincoats', 'fleece-jackets': 'Fleece Jackets',
    ponchos: 'Ponchos', shawls: 'Shawls', stoles: 'Stoles', capes: 'Capes', shrugs: 'Shrugs', 'kimono-jackets': 'Kimono Jackets',
  } },
  footwear: { label: 'Footwear', subs: {
    sneakers: 'Sneakers', 'sports-shoes': 'Sports Shoes', boots: 'Boots', sandals: 'Sandals', slippers: 'Slippers', 'flip-flops': 'Flip-Flops', slides: 'Slides', 'formal-shoes': 'Formal Shoes',
    loafers: 'Loafers', oxfords: 'Oxfords', derbies: 'Derbies', brogues: 'Brogues', moccasins: 'Moccasins', clogs: 'Clogs', flats: 'Flats', 'ballet-flats': 'Ballet Flats', heels: 'Heels',
    mules: 'Mules', pumps: 'Pumps', espadrilles: 'Espadrilles', juttis: 'Juttis / Mojari', kolhapuris: 'Kolhapuris', 'peshawari-chappals': 'Peshawari Chappals', paduka: 'Paduka',
  } },
  ethnic: { label: 'Ethnic / Indian Wear', subs: {
    saree: 'Saree', lehenga: 'Lehenga', 'ghagra-choli': 'Ghagra / Chaniya Choli', 'half-saree': 'Half Saree / Langa Voni', 'salwar-suit': 'Salwar Suit', anarkali: 'Anarkali', kurti: 'Kurti',
    blouse: 'Blouse / Choli', dupatta: 'Dupatta', patiala: 'Patiala', sharara: 'Sharara', gharara: 'Gharara', churidar: 'Churidar / Pyjama', palazzo: 'Palazzo', angrakha: 'Angrakha',
    kurta: 'Kurta', 'kurta-set': 'Kurta Set', sherwani: 'Sherwani', 'bandhgala-suit': 'Bandhgala Suit', achkan: 'Achkan', 'nehru-jacket': 'Nehru Jacket', pathani: 'Pathani Suit',
    dhoti: 'Dhoti', lungi: 'Lungi', mundu: 'Mundu',
  } },
  accessories: { label: 'Accessories', subs: {
    bags: 'Bags', wallets: 'Wallets', watches: 'Watches', belts: 'Belts', sunglasses: 'Sunglasses', eyeglasses: 'Eyeglasses', caps: 'Caps', hats: 'Hats', turbans: 'Turban / Safa / Pagri',
    topis: 'Topis', bandanas: 'Bandanas', headbands: 'Headbands', 'hair-accessories': 'Hair Accessories', scarves: 'Scarves', mufflers: 'Mufflers', gloves: 'Gloves', socks: 'Socks',
    ties: 'Ties', 'bow-ties': 'Bow Ties', 'pocket-squares': 'Pocket Squares', cufflinks: 'Cufflinks', brooches: 'Brooches', umbrellas: 'Umbrellas', handkerchiefs: 'Handkerchiefs',
    jewelry: 'Jewelry', necklaces: 'Necklaces', mangalsutra: 'Mangalsutra', earrings: 'Earrings', bangles: 'Bangles', bracelets: 'Bracelets', kada: 'Kada', rings: 'Rings', anklets: 'Anklets',
    'nose-pins': 'Nose Pins / Nath', 'maang-tikka': 'Maang Tikka', bajuband: 'Bajuband', kamarbandh: 'Kamarbandh', bindi: 'Bindi',
  } },
} as const

export type Category = keyof typeof CATEGORIES
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[]
export const subcategoriesOf = (c: Category): [string, string][] => Object.entries(CATEGORIES[c].subs)
export const subcategoryLabel = (c: Category, s: string) => (CATEGORIES[c].subs as Record<string, string>)[s] ?? s

/** What an item does in an outfit. Ethnic wear mixes complete outfits, tops, bottoms and layers, so it is decided per subcategory. */
export type Role = 'top' | 'bottom' | 'one-piece' | 'outerwear' | 'footwear' | 'accessory'
const ETHNIC_ROLES: Record<string, Role> = {
  saree: 'one-piece', lehenga: 'one-piece', 'ghagra-choli': 'one-piece', 'half-saree': 'one-piece', 'salwar-suit': 'one-piece', anarkali: 'one-piece', 'kurta-set': 'one-piece',
  sherwani: 'one-piece', 'bandhgala-suit': 'one-piece', achkan: 'one-piece', pathani: 'one-piece',
  kurti: 'top', kurta: 'top', angrakha: 'top', churidar: 'bottom', palazzo: 'bottom', patiala: 'bottom', sharara: 'bottom', gharara: 'bottom', dhoti: 'bottom', lungi: 'bottom', mundu: 'bottom',
  'nehru-jacket': 'outerwear', blouse: 'accessory', dupatta: 'accessory',
}
export function roleOf(category: Category, subcategory: string): Role {
  if (category === 'ethnic') return ETHNIC_ROLES[subcategory] ?? 'accessory'
  if (category === 'tops') return 'top'
  if (category === 'bottoms') return 'bottom'
  if (category === 'accessories') return 'accessory'
  return category
}

/** Optional personal setting. Womenswear hides clothing types sold as menswear, and the other way round. */
export const STYLE_CATEGORIES = [['female', 'Womenswear'], ['male', 'Menswear'], ['any', 'No preference']] as const
/** Subcategories that are traditionally sold in one section. Everything else is shared. */
const LEANS: Record<string, 'male' | 'female'> = {
  // women's
  'crop-tops': 'female', blouses: 'female', camisoles: 'female', 'tube-tops': 'female', 'halter-tops': 'female', bodysuits: 'female', corsets: 'female', tunics: 'female',
  skirts: 'female', skorts: 'female', culottes: 'female', capris: 'female', jeggings: 'female',
  dresses: 'female', rompers: 'female', jumpsuits: 'female', playsuits: 'female', pinafores: 'female', gowns: 'female',
  capes: 'female', shrugs: 'female', 'kimono-jackets': 'female',
  flats: 'female', 'ballet-flats': 'female', heels: 'female', mules: 'female', pumps: 'female', espadrilles: 'female',
  saree: 'female', lehenga: 'female', 'ghagra-choli': 'female', 'half-saree': 'female', 'salwar-suit': 'female', anarkali: 'female', kurti: 'female', blouse: 'female', dupatta: 'female',
  patiala: 'female', sharara: 'female', gharara: 'female',
  jewelry: 'female', necklaces: 'female', mangalsutra: 'female', earrings: 'female', bangles: 'female', anklets: 'female', 'nose-pins': 'female', 'maang-tikka': 'female', bajuband: 'female',
  kamarbandh: 'female', bindi: 'female', 'hair-accessories': 'female',
  // men's
  tuxedos: 'male', 'two-piece-suits': 'male', 'three-piece-suits': 'male', ties: 'male', 'bow-ties': 'male', 'pocket-squares': 'male', cufflinks: 'male',
  sherwani: 'male', 'bandhgala-suit': 'male', achkan: 'male', 'nehru-jacket': 'male', dhoti: 'male', pathani: 'male', kurta: 'male', lungi: 'male', mundu: 'male', 'bermuda-shorts': 'male',
}
/** True when a clothing type is shown to this style category. Shared types, "No preference" and no choice all show everything. */
export function fitsStyle(subcategory: string, style: 'male' | 'female' | 'any' | null | undefined): boolean {
  if (style !== 'male' && style !== 'female') return true
  const l = LEANS[subcategory]
  return !l || l === style
}
/** Keeps only the clothing types that suit the chosen section. `keep` stays listed so an item saved earlier can still be edited. */
export const subcategoriesFor = (entries: [string, string][], style: 'male' | 'female' | 'any' | null | undefined, keep?: string): [string, string][] =>
  entries.filter(([v]) => v === keep || fitsStyle(v, style))

export const OCCASIONS = ['casual', 'formal', 'office', 'party', 'travel', 'college', 'festive', 'sports', 'everyday'] as const
export type Occasion = (typeof OCCASIONS)[number]
export const SEASONS = ['spring', 'summer', 'monsoon', 'autumn', 'winter'] as const
export type Season = (typeof SEASONS)[number]

export const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const PAGE_SIZE = 24
