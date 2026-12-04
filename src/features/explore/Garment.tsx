import { useId } from 'react'
import { COLORS } from '@/constants/colors'
import { BUILTIN_TEMPLATES, MANNEQUIN_BASE, MANNEQUIN_FRAME, SLOT_LAYER, slotFor } from '@/constants/mannequin'
import { TEMPLATE_CROPS } from '@/constants/templateCrops'
import type { WardrobeItem } from '@/types'

const templateOf = (item: WardrobeItem) => BUILTIN_TEMPLATES[item.subcategory]

/** Multiplies a colour into a white template while keeping its outline, like the app's own mannequin renderer. */
function TintFilter({ id, hex }: { id: string; hex: string }) {
  return (
    <filter id={id} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
      <feFlood floodColor={hex} result="c" />
      <feBlend in="SourceGraphic" in2="c" mode="multiply" result="m" />
      <feComposite in="m" in2="SourceGraphic" operator="in" />
    </filter>
  )
}
const safe = (s: string) => s.replace(/[^a-zA-Z0-9]/g, '')

/** One garment on a plain tile. */
export function GarmentTile({ item, className }: { item: WardrobeItem; className?: string }) {
  const id = `t${safe(useId())}`
  const t = templateOf(item)
  const [x, y, size] = TEMPLATE_CROPS[t]
  return (
    <svg viewBox={`${x} ${y} ${size} ${size}`} role="img" aria-label={item.name} className={className}>
      <defs><TintFilter id={id} hex={COLORS[item.primary_color].hex} /></defs>
      <image href={`/mannequin/${t}.png`} width={MANNEQUIN_FRAME.width} height={MANNEQUIN_FRAME.height} filter={`url(#${id})`} />
    </svg>
  )
}

/** The mannequin wearing the given items, layered back to front. */
export function MannequinFigure({ items, label }: { items: WardrobeItem[]; label: string }) {
  const base = `m${safe(useId())}`
  const layers = [...items].sort((a, b) => SLOT_LAYER[slotFor(a.category, a.subcategory)] - SLOT_LAYER[slotFor(b.category, b.subcategory)])
  return (
    <svg viewBox={`0 0 ${MANNEQUIN_FRAME.width} ${MANNEQUIN_FRAME.height}`} role="img" aria-label={label} className="mx-auto h-full max-h-[34rem] w-auto">
      <defs>{layers.map((i) => <TintFilter key={i.id} id={`${base}${safe(i.id)}`} hex={COLORS[i.primary_color].hex} />)}</defs>
      <image href={MANNEQUIN_BASE} width={MANNEQUIN_FRAME.width} height={MANNEQUIN_FRAME.height} />
      {layers.map((i) => <image key={i.id} href={`/mannequin/${templateOf(i)}.png`} width={MANNEQUIN_FRAME.width} height={MANNEQUIN_FRAME.height} filter={`url(#${base}${safe(i.id)})`} />)}
    </svg>
  )
}
