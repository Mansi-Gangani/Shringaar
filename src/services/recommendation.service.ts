import { colorInfo, type ColorKey } from '@/constants/colors'
import { leaning, roleOf, type Occasion, type Role, type Season } from '@/constants/wardrobe'
import type { WardrobeItem } from '@/types'

/* Rule-based outfit suggestions. No AI service is involved.

   Colour rules use each item's PRIMARY colour on the painter's (red-yellow-blue) wheel.
   Neutrals (black, white, grey, beige, cream, brown, navy, silver) go with anything.
   - neutral:        every colour is a neutral
   - monochromatic:  one single colour throughout, or all non-neutrals in one family
   - warm / cool:    all non-neutrals share that temperature
   - analogous:      two or more different non-neutral hues within 90° of each other
   - complementary:  non-neutrals sit in two groups (each within 45°) that are 150–180° apart
   A combination matching none of these is treated as a clash and never suggested. */

export const SCHEMES = ['neutral', 'monochromatic', 'analogous', 'complementary', 'warm', 'cool'] as const
export type Scheme = (typeof SCHEMES)[number]

export const hueDistance = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d }

export function matchingSchemes(colors: ColorKey[]): Scheme[] {
  if (!colors.length) return []
  const chroma = colors.map(colorInfo).filter((c) => c.tone !== 'neutral')
  const out: Scheme[] = []
  if (!chroma.length) out.push('neutral')
  if (new Set(colors).size === 1 || (chroma.length > 0 && new Set(chroma.map((c) => c.family)).size === 1)) out.push('monochromatic')
  if (!chroma.length) return out
  const hues = [...new Set(chroma.map((c) => c.hue!))]
  const families = new Set(chroma.map((c) => c.family))
  if (families.size > 1 && hues.every((a) => hues.every((b) => hueDistance(a, b) <= 90))) out.push('analogous')
  const complementary = hues.some((a) => hues.some((b) =>
    hueDistance(a, b) >= 150 && hues.every((h) => hueDistance(h, a) <= 45 || hueDistance(h, b) <= 45)))
  if (complementary) out.push('complementary')
  if (chroma.every((c) => c.tone === 'warm')) out.push('warm')
  if (chroma.every((c) => c.tone === 'cool')) out.push('cool')
  return out
}

export interface RecommendationRequest {
  occasion: Occasion | ''; season: Season | ''; scheme: Scheme | ''
  preferredColors?: ColorKey[]; styleCategory?: 'male' | 'female' | 'any' | null; count?: number; random?: () => number
}
export interface Recommendation { key: string; items: WardrobeItem[]; scheme: Scheme; explanation: string; score: number }
export interface RecommendationResult { suggestions: Recommendation[]; reason: string | null }

/** Occasion must be tagged on the item. An item with no season tags counts as all-season. */
export const eligibleItems = (items: WardrobeItem[], occasion: Occasion | '', season: Season | '') =>
  items.filter((i) => (!occasion || i.occasions.includes(occasion)) && (!season || i.seasons.length === 0 || i.seasons.includes(season)))

const SCHEME_TEXT: Record<Scheme, string> = {
  neutral: 'An all-neutral palette that is easy to wear',
  monochromatic: 'Tones from a single colour family for a unified look',
  analogous: 'Neighbouring colours on the colour wheel that blend smoothly',
  complementary: 'Opposite colours on the colour wheel for confident contrast',
  warm: 'Warm shades that sit comfortably together',
  cool: 'Cool shades for a calm, fresh look',
}

function shuffle<T>(a: T[], random: () => number): T[] {
  const out = [...a]
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] }
  return out
}

export function recommend(wardrobe: WardrobeItem[], req: RecommendationRequest): RecommendationResult {
  const random = req.random ?? Math.random
  const pool = eligibleItems(wardrobe, req.occasion, req.season)
  const of = (r: Role) => shuffle(pool.filter((i) => roleOf(i.category, i.subcategory) === r), random)
  const tops = of('top'), bottoms = of('bottom'), onePiece = of('one-piece'), shoes = of('footwear')
  const layers = of('outerwear'), extras = of('accessory')

  const context = [req.occasion && `tagged “${req.occasion}”`, req.season && `suited to ${req.season}`].filter(Boolean).join(' and ')
  const missing: string[] = []
  if (!onePiece.length) {
    if (!tops.length) missing.push('a top')
    if (!bottoms.length) missing.push('a bottom')
  }
  if (!shoes.length) missing.push('footwear')
  if (!shoes.length || (!onePiece.length && (!tops.length || !bottoms.length))) {
    const need = !shoes.length && !onePiece.length && missing.length ? `${missing.join(', ')} (or a one-piece with footwear)` : missing.join(', ')
    return { suggestions: [], reason: `A complete outfit needs ${need}${context ? ` ${context}` : ''}. Add or tag more items.` }
  }

  // Sample base combinations; exhaustive for small wardrobes, random for large ones.
  const bases: WardrobeItem[][] = []
  const pairs = tops.length * bottoms.length
  const total = (pairs + onePiece.length) * shoes.length
  const pick = <T,>(a: T[]) => a[Math.floor(random() * a.length)]
  if (total <= 3000) {
    for (const s of shoes) {
      for (const t of tops) for (const b of bottoms) bases.push([t, b, s])
      for (const o of onePiece) bases.push([o, s])
    }
  } else {
    for (let n = 0; n < 3000; n++) {
      bases.push(random() < onePiece.length / (pairs + onePiece.length) ? [pick(onePiece), pick(shoes)] : [pick(tops), pick(bottoms), pick(shoes)])
    }
  }

  const wantsLayer = req.season === 'winter' || req.season === 'autumn' || req.occasion === 'formal' || req.occasion === 'office'
  const fits = (items: WardrobeItem[]) => {
    const schemes = matchingSchemes(items.map((i) => i.primary_color))
    return req.scheme ? (schemes.includes(req.scheme) ? req.scheme : null) : (schemes[0] ?? null)
  }
  const preferred = new Set(req.preferredColors ?? [])
  const scored: Recommendation[] = []
  const seen = new Set<string>()
  for (const base of bases) {
    let items = base
    let scheme = fits(items)
    if (!scheme) continue
    for (const options of [wantsLayer ? layers : [], extras]) {
      const extra = shuffle(options, random).find((x) => fits([...items, x]))
      if (extra) { items = [...items, extra]; scheme = fits(items)! }
    }
    const key = items.map((i) => i.id).sort().join('|')
    if (seen.has(key)) continue
    seen.add(key)
    // Favour preferred colours and under-worn pieces, with some randomness for variety.
    const favourite = items.filter((i) => preferred.has(i.primary_color)).length / items.length
    const fresh = items.reduce((sum, i) => sum + 1 / (1 + i.times_worn), 0) / items.length
    const styleMismatch = req.styleCategory === 'male' || req.styleCategory === 'female' ? items.filter((i) => { const l = leaning(i.subcategory); return l && l !== req.styleCategory }).length : 0
    const parts = [SCHEME_TEXT[scheme]]
    if (req.occasion) parts.push(`every piece is tagged for ${req.occasion}`)
    if (req.season) parts.push(`suitable for ${req.season}`)
    if (favourite > 0) parts.push('includes your preferred colours')
    if (items.some((i) => i.times_worn === 0)) parts.push('brings in something you have not worn yet')
    scored.push({ key, items, scheme, explanation: `${parts.join('; ')}.`, score: favourite + fresh + random() - styleMismatch * 0.75 })
  }
  if (!scored.length) {
    return { suggestions: [], reason: `Your eligible items do not form ${req.scheme ? `a ${req.scheme}` : 'a compatible'} colour combination. Try another colour option.` }
  }
  scored.sort((a, b) => b.score - a.score)
  // Prefer suggestions that differ in their main garment.
  const chosen: Recommendation[] = []
  const used = new Set<string>()
  const count = req.count ?? 4
  for (const r of scored) if (chosen.length < count && !used.has(r.items[0].id)) { chosen.push(r); used.add(r.items[0].id) }
  for (const r of scored) if (chosen.length < count && !chosen.includes(r)) chosen.push(r)
  return { suggestions: chosen, reason: null }
}

export interface DayPlan { date: string; occasion: Occasion | ''; suggestion: Recommendation | null; reason: string | null }
/**
 * Picks one outfit per day. Each day takes the best-scoring suggestion that reuses the fewest
 * pieces already chosen earlier in the week, so a varied wardrobe gives a varied week and a small
 * one still gets a plan. Occasions are cycled through when several are given.
 */
export function planWeek(
  wardrobe: WardrobeItem[],
  req: { dates: string[]; occasions: (Occasion | '')[]; season: Season | ''; preferredColors?: ColorKey[]; styleCategory?: RecommendationRequest['styleCategory']; random?: () => number },
): DayPlan[] {
  const used = new Map<string, number>()
  const occasions = req.occasions.length ? req.occasions : ['' as const]
  return req.dates.map((date, n) => {
    const occasion = occasions[n % occasions.length]
    const { suggestions, reason } = recommend(wardrobe, { occasion, season: req.season, scheme: '', preferredColors: req.preferredColors, styleCategory: req.styleCategory, count: 12, random: req.random })
    const overlap = (r: Recommendation) => r.items.reduce((sum, i) => sum + (used.get(i.id) ?? 0), 0)
    const best = [...suggestions].sort((a, b) => overlap(a) - overlap(b) || b.score - a.score)[0] ?? null
    best?.items.forEach((i) => used.set(i.id, (used.get(i.id) ?? 0) + 1))
    return { date, occasion, suggestion: best, reason: best ? null : reason }
  })
}
