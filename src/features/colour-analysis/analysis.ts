import { roleOf } from '@/constants/wardrobe'
import type { WardrobeItem } from '@/types'
import { colorDistance, namedByName, primaryShade, type Shade } from '@/utils/color'

/* Rule-based colour analysis. No AI and no photo of your face is used: you choose your skin depth and
   undertone, and the palette comes from a fixed table (below) written with shades from the colour guide.
   Colour analysis is a styling guideline, not a science, so every list says "tends to" and not "must". */

export type Undertone = 'warm' | 'cool' | 'neutral' | 'olive'
export type DepthBand = 'light' | 'medium' | 'deep'
export const UNDERTONE_KEYS: Undertone[] = ['warm', 'cool', 'neutral', 'olive']

/** Eight skin depths to choose from. The swatches are only a visual guide; judge in natural daylight. */
export const SKIN_DEPTHS = [
  { level: 1, label: 'Very fair', hex: '#f7e1d3' },
  { level: 2, label: 'Fair', hex: '#f0cdb4' },
  { level: 3, label: 'Light', hex: '#e5b994' },
  { level: 4, label: 'Light medium', hex: '#d6a276' },
  { level: 5, label: 'Medium', hex: '#c08a5c' },
  { level: 6, label: 'Medium deep', hex: '#a56e45' },
  { level: 7, label: 'Deep', hex: '#7b4b2f' },
  { level: 8, label: 'Very deep', hex: '#50301f' },
] as const
export const depthBand = (level: number): DepthBand => (level <= 3 ? 'light' : level <= 5 ? 'medium' : 'deep')

export const UNDERTONES: Record<Undertone, { label: string; blurb: string; clue: string; headline: string; advice: string }> = {
  warm: {
    label: 'Warm', blurb: 'Golden, peachy or yellow cast', clue: 'Veins look greenish. Gold jewellery looks better than silver. Cream looks better than pure white.',
    headline: 'Warm and earthy', advice: 'Colours with a golden or yellow base glow on you: sun-warmed corals, spices, olives and creamy neutrals. Icy or very blue-based shades tend to make skin look tired.',
  },
  cool: {
    label: 'Cool', blurb: 'Pink, rosy or bluish cast', clue: 'Veins look blue or purple. Silver looks better than gold. Pure white looks better than cream.',
    headline: 'Cool and clear', advice: 'Colours with a blue base make you look fresh: jewel tones, berries, true blues and crisp neutrals. Orange and mustard shades tend to look harsh.',
  },
  neutral: {
    label: 'Neutral', blurb: 'A balance of warm and cool', clue: 'Veins look both blue and green. Gold and silver both work. White and cream both work.',
    headline: 'Soft and balanced', advice: 'You can borrow from both sides. Mid-tone, slightly muted colours are the safest, while neon shades and stark extremes tend to overpower you.',
  },
  olive: {
    label: 'Olive', blurb: 'Greenish or grey-gold cast', clue: 'Skin can look slightly greenish in some lights. Veins look green. Gold looks richer than silver. Many people with brown skin have an olive undertone.',
    headline: 'Earthy and rich', advice: 'Deep, earthy and jewel colours bring out the richness in olive skin: teals, emeralds, wine and spice shades. Yellow-greens and washed-out beiges can blend into the skin and dull it.',
  },
}

/** Three quick questions that suggest an undertone. */
export const UNDERTONE_QUESTIONS = [
  { id: 'veins', text: 'Look at the veins on the inside of your wrist in daylight.', options: [['cool', 'Mostly blue or purple'], ['warm', 'Mostly green'], ['neutral', 'A mix, or I cannot tell']] },
  { id: 'metal', text: 'Which jewellery looks better against your skin?', options: [['cool', 'Silver'], ['warm', 'Gold'], ['neutral', 'Both look good']] },
  { id: 'white', text: 'Hold a pure white cloth and then a cream cloth next to your face.', options: [['cool', 'Pure white looks better'], ['warm', 'Cream looks better'], ['neutral', 'No clear difference']] },
] as const
export function suggestUndertone(answers: Partial<Record<(typeof UNDERTONE_QUESTIONS)[number]['id'], 'warm' | 'cool' | 'neutral'>>): 'warm' | 'cool' | 'neutral' | null {
  const votes = { warm: 0, cool: 0, neutral: 0 }
  for (const v of Object.values(answers)) if (v) votes[v]++
  if (Object.values(votes).reduce((a, b) => a + b, 0) < 3) return null
  const top = Math.max(votes.warm, votes.cool, votes.neutral)
  const leaders = (['warm', 'cool', 'neutral'] as const).filter((k) => votes[k] === top)
  return leaders.length === 1 ? leaders[0] : 'neutral'
}

/* ---------- Palettes (names are shades from the colour guide) ---------- */

interface PaletteNames { best: string[]; neutrals: string[]; avoid: string[] }
export const PALETTES: Record<Undertone, Record<DepthBand, PaletteNames>> = {
  warm: {
    light: { best: ['Peach', 'Apricot', 'Coral', 'Light Salmon', 'Melon', 'Mango', 'Aquamarine', 'Medium Turquoise', 'Light Green', 'Pale Goldenrod'], neutrals: ['Ivory', 'Cream', 'Champagne', 'Camel', 'Tan'], avoid: ['Jet', 'Snow', 'Lavender', 'Royal Purple', 'Fuchsia Pink', 'Steel Blue', 'Gray'] },
    medium: { best: ['Coral', 'Terra Cotta', 'Mustard', 'Saffron', 'Olive', 'Moss', 'Teal', 'Turquoise', 'Rust', 'Tomato', 'Amber'], neutrals: ['Cream', 'Camel', 'Khaki', 'Chocolate', 'Olive Drab'], avoid: ['Fuchsia Pink', 'Lavender', 'Royal Purple', 'Alice Blue', 'Silver', 'Magenta / Fuchsia'] },
    deep: { best: ['Burnt Orange', 'Rust', 'Saffron', 'Amber', 'Forest Green', 'Olive', 'Teal', 'Maroon', 'Mustard', 'Terra Cotta', 'Kelly Green', 'Poppy'], neutrals: ['Cream', 'Camel', 'Chocolate', 'Dark Olive Green', 'Ivory'], avoid: ['Lavender', 'Baby Pink', 'Alice Blue', 'Ash Gray', 'Silver', 'Baby Blue'] },
  },
  cool: {
    light: { best: ['Powder Blue', 'Baby Blue', 'Lavender', 'Lilac', 'Rose Pink', 'Pale Pink', 'Mint', 'Periwinkle', 'Cornflower Blue', 'Mauve'], neutrals: ['Snow', 'Cool Gray', 'Light Gray', 'Pearl', 'Steel Blue'], avoid: ['Orange', 'Mustard', 'Rust', 'Terra Cotta', 'Gold', 'Tomato'] },
    medium: { best: ['Rose', 'Mauve', 'Raspberry', 'Plum', 'Teal', 'Steel Blue', 'Cornflower Blue', 'Amethyst', 'Emerald', 'Wine'], neutrals: ['Charcoal', 'Cool Gray', 'Navy', 'Snow', 'Slate Gray'], avoid: ['Orange', 'Mustard', 'Rust', 'Camel', 'Gold', 'Saffron'] },
    deep: { best: ['Royal Blue', 'Cobalt', 'Emerald', 'Ruby', 'Magenta / Fuchsia', 'Hot Pink', 'Violet', 'Plum', 'Pine Green', 'True Blue', 'Sapphire'], neutrals: ['Black', 'White', 'Charcoal', 'Navy', 'Cool Gray'], avoid: ['Orange', 'Mustard', 'Rust', 'Camel', 'Khaki', 'Peach'] },
  },
  neutral: {
    light: { best: ['Rose Pink', 'Pale Pink', 'Peach', 'Aquamarine', 'Periwinkle', 'Lilac', 'Mint', 'Seafoam', 'Light Coral', 'Powder Blue'], neutrals: ['Ivory', 'Pearl', 'Light Gray', 'Taupe', 'Champagne'], avoid: ['Neon Orange', 'Electric Yellow', 'Hot Magenta', 'Jet'] },
    medium: { best: ['Rose', 'Mauve', 'Teal', 'Jade', 'Light Coral', 'Periwinkle', 'Sage', 'Plum', 'Dusty Lavender', 'Steel Blue'], neutrals: ['Taupe', 'Cream', 'Cool Gray', 'Navy', 'Camel'], avoid: ['Neon Green', 'Neon Pink Vivid', 'Electric Yellow', 'Safety Orange'] },
    deep: { best: ['Emerald', 'Sapphire', 'Ruby', 'Burgundy', 'Teal', 'Plum', 'Cobalt', 'Coral', 'Amethyst', 'Jade'], neutrals: ['Charcoal', 'Chocolate', 'Ivory', 'Navy', 'Taupe'], avoid: ['Pastel Yellow', 'Pastel Gray', 'Alabaster', 'Neon Yellow'] },
  },
  olive: {
    light: { best: ['Sage', 'Teal', 'Light Coral', 'Periwinkle', 'Peach', 'Aquamarine', 'Mint', 'Rose Pink', 'Light Salmon', 'Turquoise'], neutrals: ['Cream', 'Camel', 'Ivory', 'Taupe', 'Light Gray'], avoid: ['Lemon Yellow', 'Chartreuse', 'Pale Goldenrod', 'Neon Yellow', 'Beige'] },
    medium: { best: ['Teal', 'Emerald', 'Terra Cotta', 'Mustard', 'Olive', 'Burgundy', 'Plum', 'Coral', 'Turquoise', 'Jade', 'Rust'], neutrals: ['Cream', 'Camel', 'Charcoal', 'Chocolate', 'Navy'], avoid: ['Chartreuse', 'Lime', 'Khaki', 'Pale Goldenrod', 'Lemon Yellow'] },
    deep: { best: ['Emerald', 'Teal', 'Burgundy', 'Maroon', 'Plum', 'Mustard', 'Rust', 'Forest Green', 'Sapphire', 'Coral', 'Saffron'], neutrals: ['Cream', 'Ivory', 'Camel', 'Chocolate', 'Charcoal'], avoid: ['Chartreuse', 'Khaki', 'Lime', 'Straw', 'Pastel Yellow'] },
  },
}

interface AccessoryNames { metals: string[]; gems: string[]; bags: string[]; frames: string[] }
export const ACCESSORIES: Record<Undertone, AccessoryNames> = {
  warm: { metals: ['Gold (Metallic)', 'Rose Gold', 'Copper', 'Bronze', 'Antique Brass'], gems: ['Citrine', 'Amber', 'Coral', 'Turquoise', 'Garnet', 'Jade'], bags: ['Camel', 'Tan', 'Caramel', 'Olive', 'Terra Cotta', 'Chocolate'], frames: ['Amber', 'Chestnut', 'Bronze', 'Hazel'] },
  cool: { metals: ['Silver', 'Platinum', 'Pewter', 'Rose Gold'], gems: ['Sapphire', 'Amethyst', 'Aquamarine', 'Pearl', 'Ruby', 'Lapis Lazuli'], bags: ['Black', 'Navy', 'Cool Gray', 'Burgundy', 'Cobalt', 'Charcoal'], frames: ['Black', 'Silver', 'Navy', 'Plum'] },
  neutral: { metals: ['Rose Gold', 'Silver', 'Gold (Metallic)', 'Platinum'], gems: ['Pearl', 'Jade', 'Garnet', 'Amethyst', 'Aquamarine', 'Ruby'], bags: ['Taupe', 'Camel', 'Navy', 'Burgundy', 'Charcoal', 'Cream'], frames: ['Taupe', 'Rose Gold', 'Navy', 'Chocolate'] },
  olive: { metals: ['Gold (Metallic)', 'Old Gold (Metallic)', 'Rose Gold', 'Bronze', 'Antique Brass'], gems: ['Emerald', 'Jade', 'Garnet', 'Amber', 'Turquoise', 'Ruby'], bags: ['Caramel', 'Olive', 'Burgundy', 'Chocolate', 'Camel', 'Bronze'], frames: ['Chocolate', 'Olive', 'Amber', 'Bronze'] },
}
export const ACCESSORY_STYLE: Record<DepthBand, string> = {
  light: 'Fine, delicate pieces and softer contrast look balanced on you; very chunky or heavy pieces can overpower.',
  medium: 'Mid-weight pieces suit you, and you can go either delicate or bold.',
  deep: 'Bold, statement pieces and strong contrast stand out beautifully, and very pale, faint accessories can disappear.',
}

const shade = (name: string): Shade | null => { const n = namedByName(name); return n ? { name: n.name, hex: n.hex } : null }
const shades = (names: string[]) => names.map(shade).filter((s): s is Shade => !!s)

export interface Analysis {
  undertone: Undertone; depth: number; band: DepthBand
  best: Shade[]; neutrals: Shade[]; avoid: Shade[]
  metals: Shade[]; gems: Shade[]; bags: Shade[]; frames: Shade[]
}
export function analyse(depth: number, undertone: Undertone): Analysis {
  const band = depthBand(depth)
  const p = PALETTES[undertone][band], a = ACCESSORIES[undertone]
  return { undertone, depth, band, best: shades(p.best), neutrals: shades(p.neutrals), avoid: shades(p.avoid), metals: shades(a.metals), gems: shades(a.gems), bags: shades(a.bags), frames: shades(a.frames) }
}
/** Every shade name used by the tables above; a unit test checks each exists in the colour guide. */
export const allPaletteNames = (): string[] => [
  ...Object.values(PALETTES).flatMap((b) => Object.values(b).flatMap((p) => [...p.best, ...p.neutrals, ...p.avoid])),
  ...Object.values(ACCESSORIES).flatMap((a) => [...a.metals, ...a.gems, ...a.bags, ...a.frames]),
]

/* ---------- Trending colours ---------- */

export interface TrendColour {
  name: string; code: string; kind: 'year' | 'season' | 'core'
  /** Closest shade in the colour guide. Used for the swatch and the matching, so it is not the official Pantone value. */
  guide: string
}
export const TREND_SOURCES = [
  { label: 'Pantone Color of the Year 2027: Aqua Splash (announced 1 December 2026)', url: 'https://fashionunited.com/news/fashion/what-is-pantones-color-of-the-year-2027-meet-aqua-splash/2026120176035' },
  { label: 'Pantone New York Fashion Week Spring/Summer 2027 colour report, top 10 colours', url: 'https://fashionunited.com/news/fashion/pantone-nyfw-spring-summer-2027-color-trend-report-the-top-10-colors/2026092174743' },
] as const
export const TREND_AS_OF = 'December 2026'
export const TRENDS: TrendColour[] = [
  { name: 'Aqua Splash', code: 'PANTONE 14-4812', kind: 'year', guide: 'Medium Turquoise' },
  { name: 'Anise Flower', code: '12-0717 TCX', kind: 'season', guide: 'Pale Goldenrod' },
  { name: 'Princess Blue', code: '19-4150 TCX', kind: 'season', guide: 'Cobalt' },
  { name: 'Waterfall', code: '15-5516 TCX', kind: 'season', guide: 'Keppel' },
  { name: 'Langoustino', code: '16-1440 TCX', kind: 'season', guide: 'Cantaloupe' },
  { name: 'Chili Pepper', code: '19-1557 TCX', kind: 'season', guide: 'Cardinal' },
  { name: 'Rosy Future', code: '15-1910 TCX', kind: 'season', guide: 'Salmon Pink' },
  { name: 'Dragon Fire', code: '16-1460 TCX', kind: 'season', guide: 'Vermilion' },
  { name: 'Daiquiri Green', code: '12-0435', kind: 'season', guide: 'Pear' },
  { name: 'Hibiscus', code: '18-1762 TCX', kind: 'season', guide: 'Rose Red' },
  { name: 'Lavender Oil', code: '15-3615 TCX', kind: 'season', guide: 'Pale Lavender' },
  { name: 'Antique White', code: '11-0105 TCX', kind: 'core', guide: 'Old Lace' },
  { name: 'Tarragon', code: '15-0326 TCX', kind: 'core', guide: 'Moss' },
  { name: 'Arrowwood', code: '16-0954 TCX', kind: 'core', guide: 'Ochre' },
  { name: 'Blue Indigo', code: '19-3928 TCX', kind: 'core', guide: 'Indigo Dye' },
  { name: 'Dolphin', code: '16-2901 TCX', kind: 'core', guide: 'Cool Gray' },
]

export type TrendFit = 'great' | 'good' | 'careful'
export interface RatedTrend extends TrendColour { hex: string; fit: TrendFit; closest: Shade | null }
const GREAT = 18, GOOD = 32

const nearest = (hex: string, list: Shade[]) => {
  let best: Shade | null = null, d = Infinity
  for (const s of list) { const x = colorDistance(hex, s.hex); if (x < d) { d = x; best = s } }
  return { shade: best, distance: d }
}
/** How well a trending colour sits next to your face: close to your best colours is great; closer to your "avoid" shades is careful. */
export function rateTrends(a: Analysis, trends: TrendColour[] = TRENDS): RatedTrend[] {
  const pool = [...a.best, ...a.neutrals]
  return trends.map((t) => {
    const hex = shade(t.guide)?.hex ?? '#808080'
    const good = nearest(hex, pool), bad = nearest(hex, a.avoid)
    const fit: TrendFit = bad.distance < good.distance && bad.distance < GOOD ? 'careful' : good.distance <= GREAT ? 'great' : good.distance <= GOOD ? 'good' : 'careful'
    return { ...t, hex, fit, closest: good.shade }
  })
}

/* ---------- Your wardrobe ---------- */

export interface WardrobeCheck { considered: number; suits: WardrobeItem[]; careful: WardrobeItem[] }
/** Looks at pieces worn near the face (tops, one-pieces, outer layers and accessories) and sorts them by how well their colour suits the palette. */
export function checkWardrobe(items: WardrobeItem[], a: Analysis): WardrobeCheck {
  const pool = [...a.best, ...a.neutrals]
  const near = items.filter((i) => { const r = roleOf(i.category, i.subcategory); return r === 'top' || r === 'one-piece' || r === 'outerwear' || r === 'accessory' })
  const suits: WardrobeItem[] = [], careful: WardrobeItem[] = []
  for (const i of near) {
    const hex = primaryShade(i).hex
    const good = nearest(hex, pool).distance, bad = nearest(hex, a.avoid).distance
    if (bad < good && bad < 20) careful.push(i)
    else if (good <= 26) suits.push(i)
  }
  return { considered: near.length, suits, careful }
}
