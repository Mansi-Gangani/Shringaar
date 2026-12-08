import { describe, expect, it } from 'vitest'
import { NAMED_COLORS } from '@/constants/colorNames'
import { ACCESSORIES, PALETTES, SKIN_DEPTHS, TRENDS, allPaletteNames, analyse, checkWardrobe, depthBand, rateTrends, suggestUndertone } from '@/features/colour-analysis/analysis'
import { wardrobeItemSchema } from '@/schemas'
import type { WardrobeItem } from '@/types'
import { baseColorKey, dominantColors, namedByName, nearestNamed, normalizeHex, primaryShade, sampleColor } from '@/utils/color'

describe('colour names', () => {
  it('has the named shades from the guide', () => {
    expect(NAMED_COLORS.length).toBe(519)
    expect(NAMED_COLORS.every((c) => /^#[0-9a-f]{6}$/.test(c[1]))).toBe(true)
  })
  it('names a colour by its closest shade', () => {
    expect(nearestNamed('#ff0000').name).toBe('Red')
    expect(nearestNamed('#800020').name).toBe('Burgundy')
    expect(nearestNamed('#fffffe').name).toBe('White')
    expect(namedByName('burgundy')?.hex).toBe('#800020')
    expect(normalizeHex('F00')).toBe('#ff0000')
    expect(normalizeHex('nope')).toBeNull()
  })
  it('maps shades to the base colours used by the outfit rules', () => {
    const k = (n: string) => baseColorKey(namedByName(n)!.hex)
    expect(k('Burgundy')).toBe('maroon'); expect(k('Navy')).toBe('navy'); expect(k('Black')).toBe('black'); expect(k('White')).toBe('white')
    expect(k('Red')).toBe('red'); expect(k('Royal Blue')).toBe('blue'); expect(k('Powder Blue')).toBe('blue'); expect(k('Emerald')).toBe('green')
    expect(k('Teal')).toBe('teal'); expect(k('Yellow')).toBe('yellow'); expect(k('Orange')).toBe('orange'); expect(k('Chocolate')).toBe('brown')
    expect(k('Hot Pink')).toBe('pink'); expect(k('Purple')).toBe('purple'); expect(k('Charcoal')).toBe('black'); expect(k('Gray')).toBe('grey')
  })
  it('falls back to the base colour name for items saved earlier', () => {
    const base = { primary_color: 'maroon', secondary_color: null, primary_color_name: null, primary_color_hex: null, secondary_color_name: null, secondary_color_hex: null } as const
    expect(primaryShade(base).name).toBe('Maroon')
    expect(primaryShade({ ...base, primary_color_name: 'Burgundy', primary_color_hex: '#800020' })).toEqual({ name: 'Burgundy', hex: '#800020' })
  })
  it('accepts shades in the item form', () => {
    const form = { name: 'x', category: 'tops', subcategory: 'shirts', primary_color: 'maroon', primary_color_name: 'Burgundy', primary_color_hex: '#800020', secondary_color: '', secondary_color_name: '', secondary_color_hex: '', occasions: [], seasons: [], description: '', variant: '', fabric: '', craft: '', fit: '', pattern: '', style_tags: [] }
    expect(wardrobeItemSchema.safeParse(form).success).toBe(true)
    expect(wardrobeItemSchema.safeParse({ ...form, primary_color_hex: '' }).success).toBe(false)
  })
})

describe('reading colours from a photo', () => {
  const paint = (w: number, h: number, f: (x: number, y: number) => [number, number, number, number]) => {
    const d = new Uint8ClampedArray(w * h * 4)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d.set(f(x, y), (y * w + x) * 4)
    return d
  }
  it('finds the garment colours and ignores a plain backdrop and see-through pixels', () => {
    const w = 120, h = 120
    const d = paint(w, h, (x, y) => (x > 30 && x < 90 && y > 20 && y < 100 ? (y < 60 ? [128, 0, 32, 255] : [31, 58, 86, 255]) : [240, 240, 240, 255]))
    const found = dominantColors(d, w, h, 3)
    expect(found.map((c) => nearestNamed(c.hex).name)).toEqual(expect.arrayContaining(['Burgundy']))
    expect(found.some((c) => nearestNamed(c.hex).name === 'White' || nearestNamed(c.hex).name === 'Ghost White')).toBe(false)
    const clear = paint(w, h, (x) => (x < 60 ? [0, 0, 0, 0] : [255, 0, 0, 255]))
    expect(dominantColors(clear, w, h, 2)[0].hex).toBe('#ff0000')
  })
  it('samples a spot and skips transparent pixels', () => {
    const d = paint(10, 10, (x) => (x < 5 ? [0, 0, 0, 0] : [10, 20, 30, 255]))
    expect(sampleColor(d, 10, 10, 8, 5, 1)).toBe('#0a141e')
    expect(sampleColor(d, 10, 10, 1, 5, 1)).toBeNull()
  })
})

describe('colour analysis', () => {
  it('only uses shades that exist in the colour guide', () => {
    const missing = [...new Set(allPaletteNames())].filter((n) => !namedByName(n))
    expect(missing).toEqual([])
    expect(TRENDS.filter((t) => !namedByName(t.guide)).map((t) => t.name)).toEqual([])
  })
  it('has a full palette for every undertone and depth', () => {
    for (const u of ['warm', 'cool', 'neutral', 'olive'] as const) {
      expect(ACCESSORIES[u].metals.length).toBeGreaterThan(2)
      for (const band of ['light', 'medium', 'deep'] as const) { expect(PALETTES[u][band].best.length).toBeGreaterThan(5); expect(PALETTES[u][band].avoid.length).toBeGreaterThan(2) }
    }
    expect(SKIN_DEPTHS.map((d) => depthBand(d.level))).toEqual(['light', 'light', 'light', 'medium', 'medium', 'deep', 'deep', 'deep'])
  })
  it('suggests an undertone from the answers', () => {
    expect(suggestUndertone({ veins: 'cool', metal: 'cool', white: 'warm' })).toBe('cool')
    expect(suggestUndertone({ veins: 'warm', metal: 'cool', white: 'neutral' })).toBe('neutral')
    expect(suggestUndertone({ veins: 'warm' })).toBeNull()
  })
  it('rates trends differently for warm and cool skin', () => {
    const fit = (u: 'warm' | 'cool', name: string) => rateTrends(analyse(5, u)).find((t) => t.name === name)!.fit
    expect(fit('warm', 'Langoustino')).not.toBe('careful')
    expect(fit('cool', 'Langoustino')).toBe('careful')
    expect(fit('cool', 'Princess Blue')).not.toBe('careful')
    expect(rateTrends(analyse(2, 'cool'))).toHaveLength(TRENDS.length)
  })
  it('sorts wardrobe pieces by how well they suit the palette', () => {
    const mk = (id: string, hex: string, sub = 'shirts'): WardrobeItem => ({ id, name: id, category: 'tops', subcategory: sub, primary_color: baseColorKey(hex), primary_color_hex: hex, primary_color_name: 'x' } as WardrobeItem)
    const r = checkWardrobe([mk('teal', '#008080'), mk('rust', '#b7410e'), { ...mk('jeans', '#1560bd'), category: 'bottoms', subcategory: 'jeans' }], analyse(5, 'warm'))
    expect(r.considered).toBe(2)
    expect(r.suits.map((i) => i.id)).toContain('teal'); expect(r.suits.map((i) => i.id)).toContain('rust')
  })
})
