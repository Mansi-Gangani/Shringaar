/// <reference types="node" />
import { describe, expect, it } from 'vitest'
import { BUILTIN_TEMPLATES, slotFor } from '@/constants/mannequin'
import { CATEGORIES, CATEGORY_KEYS, splitSubcategories, subcategoriesOf } from '@/constants/wardrobe'
import { addPlacement, equip, fromPixels, moveLayer, placementsToSelection, selectionToPlacements, toPixels } from '@/features/outfit-studio/composition'
import { validateImageFile, wardrobeItemSchema } from '@/schemas'
import { computeStatistics } from '@/services/analytics.service'
import { matchingSchemes, recommend } from '@/services/recommendation.service'
import type { OutfitWithItems, WardrobeItem, WearLog } from '@/types'
import { addDays, monthGrid, startOfWeek, weekDays } from '@/utils/date'
import { existsSync } from 'node:fs'

let n = 0
const item = (p: Partial<WardrobeItem>): WardrobeItem => ({
  id: `i${++n}`, user_id: 'u', name: `Item ${n}`, category: 'tops', subcategory: 't-shirts', primary_color: 'white', secondary_color: null,
  occasions: ['casual'], seasons: [], description: null, image_url: 'u/x.png', mannequin_asset_url: null, times_worn: 0,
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
  it('ranks matching items first but never removes the others', () => {
    expect(first('male')).toContain('bottom')
    expect(recommend(wardrobe, { occasion: '', season: '', scheme: '', count: 10, styleCategory: 'male' }).suggestions.some((s) => s.items.some((i) => i.id === 'skirt'))).toBe(true)
  })
  it('is neutral when unset or no preference', () => {
    expect(first(null)).toEqual(first('any'))
  })
  it('splits subcategories without dropping any', () => {
    const all = subcategoriesOf('bottoms')
    const [a, b] = splitSubcategories(all, 'male')
    expect([...a, ...b].length).toBe(all.length)
    expect(b.map(([v]) => v)).toContain('skirts')
    expect(splitSubcategories(all, 'any')).toEqual([all, []])
    expect(splitSubcategories(all, null)).toEqual([all, []])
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
    const form = { name: 'x', category: 'tops', subcategory: 'jeans', primary_color: 'red', secondary_color: '', occasions: [], seasons: [], description: '' }
    expect(wardrobeItemSchema.safeParse(form).success).toBe(false)
    expect(wardrobeItemSchema.safeParse({ ...form, subcategory: 'shirts' }).success).toBe(true)
  })
})
