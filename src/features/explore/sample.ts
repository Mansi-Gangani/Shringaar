import type { ColorKey } from '@/constants/colors'
import type { Category, Occasion, Season } from '@/constants/wardrobe'
import type { WardrobeItem } from '@/types'

const make = (n: number, name: string, category: Category, subcategory: string, primary_color: ColorKey, occasions: Occasion[], seasons: Season[] = []): WardrobeItem => ({
  id: `sample-${n}`, user_id: 'sample', name, category, subcategory, primary_color, secondary_color: null, primary_color_name: null, primary_color_hex: null, secondary_color_name: null, secondary_color_hex: null, occasions, seasons, description: null,
  image_url: '', mannequin_asset_url: null, variant: null, fabric: null, craft: null, fit: null, pattern: null, style_tags: [], times_worn: n % 4, created_at: '2026-01-01', updated_at: '2026-01-01',
})

/** Made-up pieces for the public preview. Nothing here belongs to a real person. */
export const SAMPLE_WARDROBE: WardrobeItem[] = [
  make(1, 'White Cotton Tee', 'tops', 't-shirts', 'white', ['casual', 'college', 'everyday', 'travel']),
  make(2, 'Navy Linen Shirt', 'tops', 'shirts', 'navy', ['office', 'casual', 'formal'], ['spring', 'summer']),
  make(3, 'Mustard Knit Sweater', 'tops', 'sweaters', 'mustard', ['casual', 'college', 'festive'], ['autumn', 'winter']),
  make(4, 'Olive Hoodie', 'tops', 'hoodies', 'olive', ['casual', 'college', 'sports', 'travel']),
  make(5, 'Blue Straight Jeans', 'bottoms', 'jeans', 'blue', ['casual', 'college', 'travel', 'everyday']),
  make(6, 'Beige Trousers', 'bottoms', 'trousers', 'beige', ['office', 'formal', 'casual']),
  make(7, 'Maroon Midi Skirt', 'bottoms', 'skirts', 'maroon', ['party', 'festive', 'college']),
  make(8, 'Grey Joggers', 'bottoms', 'joggers', 'grey', ['sports', 'casual', 'travel']),
  make(9, 'Teal Wrap Dress', 'one-piece', 'dresses', 'teal', ['party', 'festive', 'casual']),
  make(10, 'Black Blazer', 'outerwear', 'blazers', 'black', ['office', 'formal', 'party'], ['autumn', 'winter', 'spring']),
  make(11, 'White Sneakers', 'footwear', 'sneakers', 'white', ['casual', 'college', 'travel', 'everyday', 'sports']),
  make(12, 'Brown Leather Boots', 'footwear', 'boots', 'brown', ['casual', 'office', 'travel'], ['autumn', 'winter']),
  make(13, 'Black Formal Shoes', 'footwear', 'formal-shoes', 'black', ['formal', 'office']),
  make(14, 'Brown Tote Bag', 'accessories', 'bags', 'brown', ['casual', 'office', 'college']),
]

export const SAMPLE_LOOKS: { name: string; ids: string[] }[] = [
  { name: 'College day', ids: ['sample-1', 'sample-5', 'sample-11', 'sample-14'] },
  { name: 'Office', ids: ['sample-2', 'sample-6', 'sample-10', 'sample-13'] },
  { name: 'Evening out', ids: ['sample-9', 'sample-10', 'sample-12'] },
]

export const sampleById = (id: string) => SAMPLE_WARDROBE.find((i) => i.id === id)!
