/// <reference types="node" />
import { describe, expect, it } from 'vitest'
import { BUILTIN_TEMPLATES, slotFor } from '@/constants/mannequin'
import { CATEGORIES, CATEGORY_KEYS, fitsStyle, roleOf, subcategoriesFor, subcategoriesOf } from '@/constants/wardrobe'
import { addPlacement, equip, fromPixels, moveLayer, placementsToSelection, selectionToPlacements, toPixels } from '@/features/outfit-studio/composition'
import { validateImageFile, wardrobeItemSchema } from '@/schemas'
import { computeStatistics } from '@/services/analytics.service'
import { matchingSchemes, planWeek, recommend } from '@/services/recommendation.service'
import type { OutfitWithItems, WardrobeItem, WearLog } from '@/types'
import { CRAFTS, VARIANTS } from '@/constants/catalogue'
import { readFileSync } from 'node:fs'
import { removeBackdrop } from '@/utils/background'
import { addDays, monthGrid, startOfWeek, weekDays } from '@/utils/date'
import { existsSync } from 'node:fs'

let n = 0
const item = (p: Partial<WardrobeItem>): WardrobeItem => ({
  id: `i${++n}`, user_id: 'u', name: `Item ${n}`, category: 'tops', subcategory: 't-shirts', primary_color: 'white', secondary_color: null, primary_color_name: null, primary_color_hex: null, secondary_color_name: null, secondary_color_hex: null,
  occasions: ['casual'], seasons: [], description: null, image_url: 'u/x.png', mannequin_asset_url: null, variant: null, fabric: null, craft: null, fit: null, pattern: null, style_tags: [], times_worn: 0,
  created_at: '2026-01-01', updated_at: '2026-01-01', ...p,
})
const rng = () => { let h = 1; return () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296 } }

describe('colour rules', () => {
  it('classifies each scheme', () => {
    expect(matchingSchemes(['black', 'white', 'navy'])).toEqual(['neutral'])
    expect(matchingSchemes(['red', 'maroon', 'pink'])).toContain('monochromatic')
    expect(matchingSchemes(['black', 'black'])).toContain('monochromatic')
    expect(matchingSchemes(['red', 'orange'])).toEqual(expect.arrayContaining(['analogous', 'warm']))
    expect(matchingSchemes(['blue', 'green', 'white'])).toEqual(expect.arrayContaining(['analogous', 'cool']))
    for (const pair of [['red', 'green'], ['blue', 'orange'], ['yellow', 'purple']] as const) expect(matchingSchemes([...pair])).toContain('complementary')
  })
  it('rejects clashes', () => {
    expect(matchingSchemes(['red', 'blue'])).toEqual([])
    expect(matchingSchemes(['red', 'green', 'blue'])).toEqual([])
  })
})

describe('recommendations', () => {
  const wardrobe = [
    item({ id: 'top' }), item({ id: 'office-top', occasions: ['office'] }),
    item({ id: 'bottom', category: 'bottoms', subcategory: 'jeans', primary_color: 'blue' }),
    item({ id: 'shoe', category: 'footwear', subcategory: 'sneakers' }),
    item({ id: 'winter-shoe', category: 'footwear', subcategory: 'boots', seasons: ['winter'] }),
    item({ id: 'dress', category: 'one-piece', subcategory: 'dresses', primary_color: 'black' }),
  ]
  it('returns only complete outfits of owned, eligible items', () => {
    const { suggestions } = recommend(wardrobe, { occasion: 'casual', season: 'summer', scheme: '', count: 10, random: rng() })
    expect(suggestions.length).toBeGreaterThan(0)
    for (const s of suggestions) {
      const cats = s.items.map((i) => i.category)
      expect(cats).toContain('footwear')
      expect(cats.includes('one-piece') ? !cats.includes('tops') && !cats.includes('bottoms') : cats.includes('tops') && cats.includes('bottoms')).toBe(true)
      for (const i of s.items) {
        expect(wardrobe).toContain(i)
        expect(i.occasions).toContain('casual')
        expect(i.id).not.toBe('winter-shoe')
      }
    }
  })
  it('honours the requested scheme', () => {
    const r = recommend(wardrobe, { occasion: '', season: '', scheme: 'neutral', random: rng() })
    for (const s of r.suggestions) expect(s.items.every((i) => i.primary_color !== 'blue')).toBe(true)
    expect(recommend(wardrobe, { occasion: '', season: '', scheme: 'complementary', random: rng() }).suggestions).toEqual([])
  })
  it('explains what is missing', () => {
    expect(recommend(wardrobe, { occasion: 'office', season: '', scheme: '' }).reason).toMatch(/footwear/)
    expect(recommend([], { occasion: '', season: '', scheme: '' }).suggestions).toEqual([])
  })
})

describe('style category', () => {
  const wardrobe = [
    item({ id: 'top' }), item({ id: 'shoe', category: 'footwear', subcategory: 'sneakers' }),
    item({ id: 'bottom', category: 'bottoms', subcategory: 'jeans', primary_color: 'blue' }),
    item({ id: 'skirt', category: 'bottoms', subcategory: 'skirts', primary_color: 'blue' }),
  ]
  const first = (style: 'male' | 'female' | 'any' | null) => recommend(wardrobe, { occasion: '', season: '', scheme: '', count: 1, styleCategory: style, random: rng() }).suggestions[0].items.map((i) => i.id)
  it('leaves out clothing of the other section but keeps shared pieces', () => {
    const ids = (style: 'male' | 'female') => recommend(wardrobe, { occasion: '', season: '', scheme: '', count: 20, styleCategory: style }).suggestions.flatMap((s) => s.items.map((i) => i.id))
    expect(ids('male')).toContain('bottom')
    expect(ids('male')).not.toContain('skirt')
    expect(ids('female')).toContain('skirt')
  })
  it('hides menswear from women and womenswear from men in suggestions', () => {
    const w = [
      item({ id: 'tie', category: 'accessories', subcategory: 'ties', primary_color: 'navy' }),
      item({ id: 'dress', category: 'one-piece', subcategory: 'dresses', primary_color: 'navy' }),
      item({ id: 'shoe2', category: 'footwear', subcategory: 'sneakers' }),
    ]
    const all = (style: 'male' | 'female' | 'any' | null) => recommend(w, { occasion: '', season: '', scheme: '', count: 20, styleCategory: style }).suggestions.flatMap((s) => s.items.map((i) => i.id))
    expect(all('female')).not.toContain('tie'); expect(all('female')).toContain('dress')
    expect(all('male')).not.toContain('dress')
    expect(all('any')).toContain('dress'); expect(all(null)).toContain('dress')
  })
  it('is neutral when unset or no preference', () => {
    expect(first(null)).toEqual(first('any'))
  })
  it('filters clothing types by style, but keeps the one being edited', () => {
    const all = subcategoriesOf('bottoms')
    const male = subcategoriesFor(all, 'male').map(([v]) => v)
    expect(male).not.toContain('skirts'); expect(male).toContain('jeans')
    expect(subcategoriesFor(all, 'male', 'skirts').map(([v]) => v)).toContain('skirts')
    expect(subcategoriesFor(all, 'any')).toEqual(all)
    expect(subcategoriesFor(all, null)).toEqual(all)
    expect(subcategoriesFor(subcategoriesOf('footwear'), 'female').map(([v]) => v)).toContain('heels')
    expect(subcategoriesFor(subcategoriesOf('footwear'), 'male').map(([v]) => v)).not.toContain('heels')
    expect(fitsStyle('sherwani', 'female')).toBe(false); expect(fitsStyle('saree', 'male')).toBe(false); expect(fitsStyle('jeans', 'female')).toBe(true)
  })
})

describe('week planning', () => {
  const rich = [
    item({ id: 't1' }), item({ id: 't2', primary_color: 'black' }), item({ id: 't3', primary_color: 'grey' }),
    item({ id: 'b1', category: 'bottoms', subcategory: 'jeans', primary_color: 'blue' }), item({ id: 'b2', category: 'bottoms', subcategory: 'trousers', primary_color: 'black' }),
    item({ id: 's1', category: 'footwear', subcategory: 'sneakers' }), item({ id: 's2', category: 'footwear', subcategory: 'boots', primary_color: 'black' }),
  ]
  const dates = ['2026-12-07', '2026-12-08', '2026-12-09']
  it('gives one complete outfit per date and varies the main piece', () => {
    const plan = planWeek(rich, { dates, occasions: ['casual'], season: '', random: rng() })
    expect(plan.map((p) => p.date)).toEqual(dates)
    expect(plan.every((p) => p.suggestion && p.suggestion.items.length >= 3)).toBe(true)
    expect(new Set(plan.map((p) => p.suggestion!.items[0].id)).size).toBeGreaterThan(1)
  })
  it('still plans with a tiny wardrobe by repeating pieces', () => {
    const tiny = rich.filter((i) => ['t1', 'b1', 's1'].includes(i.id))
    expect(planWeek(tiny, { dates, occasions: [''], season: '', random: rng() }).every((p) => p.suggestion)).toBe(true)
  })
  it('cycles occasions and explains gaps', () => {
    const plan = planWeek(rich, { dates, occasions: ['casual', 'formal'], season: '', random: rng() })
    expect(plan.map((p) => p.occasion)).toEqual(['casual', 'formal', 'casual'])
    expect(plan[1].suggestion).toBeNull()
    expect(plan[1].reason).toMatch(/complete outfit/)
  })
})

describe('catalogue', () => {
  it('matches the database rule exactly, so every option can be saved', () => {
    const sql = readFileSync('supabase/migrations/20261205000006_wardrobe_catalogue.sql', 'utf8')
    for (const [category, { subs }] of Object.entries(CATEGORIES)) {
      const line = sql.split('\n').find((l) => l.includes(`category = '${category}'`))
      expect(line, category).toBeTruthy()
      const inSql = [...line!.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]).slice(1)
      expect(inSql.sort()).toEqual(Object.keys(subs).sort())
    }
  })
  it('gives every subcategory a role and has no duplicate keys across categories', () => {
    const seen = new Set<string>()
    for (const c of CATEGORY_KEYS) for (const [sub] of subcategoriesOf(c)) {
      expect(seen.has(sub), `${sub} repeated`).toBe(false); seen.add(sub)
      expect(['top', 'bottom', 'one-piece', 'outerwear', 'footwear', 'accessory']).toContain(roleOf(c, sub))
    }
  })
  it('only suggests details for real subcategories', () => {
    const all = new Set(CATEGORY_KEYS.flatMap((c) => subcategoriesOf(c).map(([s]) => s)))
    for (const key of Object.keys(VARIANTS)) expect(all.has(key), key).toBe(true)
    expect(CRAFTS).toContain('Patan Patola')
  })
})

describe('Indian wear', () => {
  const saree = item({ id: 'saree', category: 'ethnic', subcategory: 'saree', primary_color: 'maroon', occasions: ['festive'] })
  const jutti = item({ id: 'jutti', category: 'footwear', subcategory: 'juttis', primary_color: 'gold', occasions: ['festive'] })
  it('knows what each piece does in an outfit', () => {
    expect(roleOf('ethnic', 'saree')).toBe('one-piece')
    expect(roleOf('ethnic', 'kurta')).toBe('top')
    expect(roleOf('ethnic', 'churidar')).toBe('bottom')
    expect(roleOf('ethnic', 'nehru-jacket')).toBe('outerwear')
    expect(roleOf('tops', 't-shirts')).toBe('top')
    expect(Object.values(CATEGORIES.ethnic.subs).length).toBeGreaterThan(10)
  })
  it('suggests a saree with footwear as a complete outfit', () => {
    const r = recommend([saree, jutti], { occasion: 'festive', season: '', scheme: '', count: 3, random: rng() })
    expect(r.suggestions[0].items.map((i) => i.id).sort()).toEqual(['jutti', 'saree'])
  })
  it('pairs a kurta with a churidar and shoes, and shows menswear only to men', () => {
    const kurta = item({ id: 'kurta', category: 'ethnic', subcategory: 'kurta', primary_color: 'cream', occasions: ['festive'] })
    const churidar = item({ id: 'ch', category: 'ethnic', subcategory: 'churidar', primary_color: 'beige', occasions: ['festive'] })
    expect(recommend([kurta, churidar, jutti], { occasion: 'festive', season: '', scheme: '', count: 1, random: rng() }).suggestions[0].items).toHaveLength(3)
    const men = subcategoriesFor(subcategoriesOf('ethnic'), 'male').map(([v]) => v)
    expect(men).toContain('kurta'); expect(men).not.toContain('saree'); expect(men).not.toContain('lehenga')
    const women = subcategoriesFor(subcategoriesOf('ethnic'), 'female').map(([v]) => v)
    expect(women).toContain('saree'); expect(women).not.toContain('sherwani')
  })
})

describe('background removal', () => {
  type Paint = (x: number, y: number) => [number, number, number, number]
  const make = (w: number, h: number, paint: Paint) => {
    const d = new Uint8ClampedArray(w * h * 4)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d.set(paint(x, y), (y * w + x) * 4)
    return d
  }
  const WHITE: [number, number, number, number] = [245, 245, 243, 255], RED: [number, number, number, number] = [200, 30, 40, 255]
  const inShirt = (x: number, y: number) => x >= 60 && x < 140 && y >= 50 && y < 150
  it('removes a plain backdrop, keeps interior colours, and crops to the garment', () => {
    // White button inside the red shirt must stay: it is not connected to the edge.
    const src = make(200, 200, (x, y) => (inShirt(x, y) ? ((x - 100) ** 2 + (y - 100) ** 2 < 100 ? WHITE : RED) : WHITE))
    const r = removeBackdrop(src, 200, 200)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.width).toBeLessThan(110); expect(r.height).toBeLessThan(130)
    const alpha = (x: number, y: number) => r.data[(y * r.width + x) * 4 + 3]
    expect(alpha(0, 0)).toBe(0)
    expect(alpha(r.width >> 1, r.height >> 1)).toBe(255)
  })
  it('keeps the original when the background is busy', () => {
    let s = 7; const noise = () => { s = (s * 1664525 + 1013904223) >>> 0; return s % 256 }
    const r = removeBackdrop(make(120, 120, () => [noise(), noise(), noise(), 255]), 120, 120)
    expect(r).toEqual({ ok: false, reason: 'busy' })
  })
  it('keeps the original when the garment matches the backdrop', () => {
    const r = removeBackdrop(make(120, 120, () => WHITE), 120, 120)
    expect(r.ok).toBe(false)
  })
  it('leaves already transparent photos alone', () => {
    const r = removeBackdrop(make(100, 100, (x, y) => (x > 30 && x < 70 && y > 30 && y < 70 ? RED : [0, 0, 0, 0])), 100, 100)
    expect(r).toEqual({ ok: false, reason: 'transparent' })
  })
  it('drops stray specks but keeps a second large piece', () => {
    const src = make(200, 100, (x, y) => ((x >= 20 && x < 70 && y >= 20 && y < 80) || (x >= 110 && x < 160 && y >= 20 && y < 80) || (x === 95 && y === 50) ? RED : WHITE))
    const r = removeBackdrop(src, 200, 100)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.width).toBeGreaterThan(130)
  })
})

describe('composition', () => {
  const base = { wardrobe_item_id: 'a', slot: null, position_x: 0.25, position_y: 0.6, scale: 0.4, rotation: 30, z_index: 0 }
  it('keeps relative layout at any canvas width', () => {
    for (const width of [320, 500, 1200]) {
      const box = toPixels(base, width, 1.3)
      expect(box.x / width).toBeCloseTo(0.25)
      expect(box.width / width).toBeCloseTo(0.4)
      const back = fromPixels(base, box, width)
      for (const k of ['position_x', 'position_y', 'scale', 'rotation'] as const) expect(back[k]).toBeCloseTo(base[k])
    }
  })
  it('clamps off-canvas values to database limits', () => {
    const p = fromPixels(base, { x: -500, y: 99999, width: 1, rotation: 725 }, 400)
    expect(p).toMatchObject({ position_x: 0, position_y: 1, scale: 0.08, rotation: 5 })
  })
  it('re-orders layers', () => {
    const three = ['a', 'b', 'c'].reduce((l, id) => addPlacement(l, id), [] as typeof base[] as Parameters<typeof addPlacement>[0])
    const moved = moveLayer(three, 0, 1)
    expect(moved.map((p) => [p.wardrobe_item_id, p.z_index])).toEqual([['b', 0], ['a', 1], ['c', 2]])
    expect(moveLayer(three, 0, -1)).toBe(three)
  })
  it('one-piece replaces top and bottom, and slots round-trip', () => {
    let s = equip({}, item({ id: 't' }))
    s = equip(s, item({ id: 'b', category: 'bottoms', subcategory: 'jeans' }))
    s = equip(s, item({ id: 'd', category: 'one-piece', subcategory: 'dresses' }))
    expect(s).toEqual({ one_piece: 'd' })
    expect(placementsToSelection(selectionToPlacements(s))).toEqual(s)
    expect(slotFor('accessories', 'sunglasses')).toBe('eyewear')
  })
  it('every built-in template exists on disk and matches the database pattern', () => {
    for (const path of Object.values(BUILTIN_TEMPLATES)) {
      expect(existsSync(`public/mannequin/${path}.png`)).toBe(true)
      expect(`builtin:${path}`).toMatch(/^builtin:[a-z_]+\/[a-z]+$/)
    }
    for (const sub of Object.keys(BUILTIN_TEMPLATES)) expect(CATEGORY_KEYS.some((c) => sub in CATEGORIES[c].subs)).toBe(true)
  })
})

describe('statistics, dates and validation', () => {
  it('derives figures from records', () => {
    const items = [item({ times_worn: 3, primary_color: 'red' }), item({ times_worn: 0 })]
    const outfit = { id: 'o', title: 'A', is_favorite: true, items: [] } as unknown as OutfitWithItems
    const logs: WearLog[] = ['2026-11-30', '2026-12-01', '2026-11-20'].map((worn_date, i) => ({ id: `${i}`, outfit_id: 'o', outfit_title: 'A', worn_date, created_at: '' }))
    const s = computeStatistics(items, [outfit], logs, '2026-12-01')
    expect(s).toMatchObject({ totalItems: 2, totalOutfits: 1, totalWears: 3, repeatedOutfits: 1 })
    expect(s.mostWornItems).toHaveLength(1)
    expect(s.leastWornItems[0].times_worn).toBe(0)
    expect(s.weekly.map((d) => d.wears)).toEqual([1, 1, 0, 0, 0, 0, 0])
    expect(s.usage.at(-1)!.wears).toBe(2)
  })
  it('builds Monday-first weeks', () => {
    expect(startOfWeek('2026-12-06')).toBe('2026-11-30')
    expect(weekDays('2026-12-01')).toHaveLength(7)
    const grid = monthGrid('2026-12-15')
    expect(grid[0]).toBe('2026-11-30'); expect(grid.length % 7).toBe(0); expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
  it('validates uploads and item forms', () => {
    expect(validateImageFile({ type: 'image/gif', size: 10 })).toMatch(/JPG/)
    expect(validateImageFile({ type: 'image/png', size: 11 * 1024 * 1024 })).toMatch(/10 MB/)
    expect(validateImageFile({ type: 'image/webp', size: 100 })).toBeNull()
    const form = { name: 'x', category: 'tops', subcategory: 'jeans', primary_color: 'red', primary_color_name: 'Red', primary_color_hex: '#ff0000', secondary_color: '', secondary_color_name: '', secondary_color_hex: '', occasions: [], seasons: [], description: '', variant: '', fabric: '', craft: '', fit: '', pattern: '', style_tags: [] }
    expect(wardrobeItemSchema.safeParse(form).success).toBe(false)
    expect(wardrobeItemSchema.safeParse({ ...form, subcategory: 'shirts' }).success).toBe(true)
  })
})
