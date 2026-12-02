import { COLORS, COLOR_KEYS } from '@/constants/colors'
import { CATEGORIES, CATEGORY_KEYS } from '@/constants/wardrobe'
import type { OutfitWithItems, WardrobeItem, WearLog } from '@/types'
import { addDays, formatDate, startOfWeek, weekDays } from '@/utils/date'

/** Pure calculations over database rows. */
export function computeStatistics(items: WardrobeItem[], outfits: OutfitWithItems[], logs: WearLog[], today: string) {
  const wears = new Map<string, number>()
  for (const l of logs) if (l.outfit_id) wears.set(l.outfit_id, (wears.get(l.outfit_id) ?? 0) + 1)
  const ranked = outfits.map((outfit) => ({ outfit, wears: wears.get(outfit.id) ?? 0 }))
  const byWorn = [...items].sort((a, b) => b.times_worn - a.times_worn || a.name.localeCompare(b.name))

  const thisWeek = startOfWeek(today)
  return {
    totalItems: items.length,
    totalOutfits: outfits.length,
    favorites: outfits.filter((o) => o.is_favorite),
    totalWears: logs.length,
    mostWornItems: byWorn.filter((i) => i.times_worn > 0).slice(0, 5),
    leastWornItems: [...byWorn].reverse().slice(0, 5),
    mostWornOutfits: ranked.filter((r) => r.wears > 0).sort((a, b) => b.wears - a.wears).slice(0, 5),
    rarelyWornOutfits: ranked.filter((r) => r.wears <= 1).sort((a, b) => a.wears - b.wears).slice(0, 5),
    repeatedOutfits: ranked.filter((r) => r.wears > 1).length,
    categories: CATEGORY_KEYS.map((c) => ({ name: CATEGORIES[c].label, count: items.filter((i) => i.category === c).length })).filter((c) => c.count),
    colors: COLOR_KEYS.map((c) => ({ name: COLORS[c].label, hex: COLORS[c].hex, count: items.filter((i) => i.primary_color === c).length }))
      .filter((c) => c.count).sort((a, b) => b.count - a.count),
    usage: Array.from({ length: 8 }, (_, i) => {
      const start = addDays(thisWeek, (i - 7) * 7)
      const end = addDays(start, 6)
      return { week: formatDate(start, { day: 'numeric', month: 'short' }), wears: logs.filter((l) => l.worn_date >= start && l.worn_date <= end).length }
    }),
    weekly: weekDays(today).map((d) => ({ day: formatDate(d, { weekday: 'short' }), wears: logs.filter((l) => l.worn_date === d).length })),
  }
}
