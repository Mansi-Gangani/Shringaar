import type { ColorKey } from '@/constants/colors'
import type { Undertone } from '@/features/colour-analysis/analysis'
import type { Slot } from '@/constants/mannequin'
import type { Category, Occasion, Season } from '@/constants/wardrobe'

export type ThemeMode = 'light' | 'dark' | 'system'
export type EditorMode = 'mannequin' | 'flatlay'

export interface Profile { id: string; full_name: string; avatar_url: string | null; preferred_style: string | null; style_category: StyleCategory | null; skin_tone: number | null; undertone: Undertone | null; created_at: string; updated_at: string }
export interface UserPreferences { id: string; user_id: string; theme: ThemeMode; preferred_colors: ColorKey[]; preferred_occasions: Occasion[] }

export interface WardrobeItem {
  id: string; user_id: string; name: string; category: Category; subcategory: string
  primary_color: ColorKey; secondary_color: ColorKey | null
  /** Exact shade picked for the item (null on items saved before shades existed). */
  primary_color_name: string | null; primary_color_hex: string | null; secondary_color_name: string | null; secondary_color_hex: string | null
  occasions: Occasion[]; seasons: Season[]
  description: string | null; image_url: string; mannequin_asset_url: string | null
  variant: string | null; fabric: string | null; craft: string | null; fit: string | null; pattern: string | null; style_tags: string[]
  times_worn: number; created_at: string; updated_at: string
}
export interface Outfit {
  id: string; user_id: string; title: string; mode: EditorMode; occasion: Occasion | null; background: string
  preview_image_url: string | null; is_favorite: boolean; created_at: string; updated_at: string
}
/** Coordinates are normalised: x/y = item centre as a fraction of canvas, scale = width fraction. */
export interface Placement { wardrobe_item_id: string; slot: Slot | null; position_x: number; position_y: number; scale: number; rotation: number; z_index: number }
export interface OutfitItem extends Placement { id: string; outfit_id: string }
export interface OutfitWithItems extends Outfit { items: OutfitItem[] }
export interface PlannerEntry { id: string; user_id: string; outfit_id: string; planned_date: string; note: string | null }
export interface WearLog { id: string; outfit_id: string | null; outfit_title: string; worn_date: string; created_at: string }

export type StyleCategory = 'male' | 'female' | 'any'
