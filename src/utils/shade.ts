import type { ColorKey } from '@/constants/colors'
import { baseColorKey, legacyShade, nearestNamed } from './color'

/** One colour choice for an item: its exact shade plus the base colour the outfit rules use. */
export interface ShadeValue { key: ColorKey | ''; name: string; hex: string }
export const NO_SHADE: ShadeValue = { key: '', name: '', hex: '' }

/** Names any colour from its HEX code. The exact HEX is kept; the name is the closest shade in the colour guide. */
export function shadeFromHex(hex: string): ShadeValue {
  return { key: baseColorKey(hex), name: nearestNamed(hex).name, hex }
}
/** The starting value for an item that may have been saved before shades existed. */
export function shadeOfItem(key: ColorKey | null, name: string | null, hex: string | null): ShadeValue {
  if (!key) return NO_SHADE
  return name && hex ? { key, name, hex } : { key, ...legacyShade(key) }
}
