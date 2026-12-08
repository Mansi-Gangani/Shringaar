import { Check } from 'lucide-react'
import { COLORS, COLOR_KEYS, type ColorKey } from '@/constants/colors'
import { titleCase } from '@/constants/wardrobe'
import { cn } from '@/utils/cn'

export function ChipGroup<T extends string>({ legend, options, value, onChange }: { legend: string; options: readonly T[]; value: T[]; onChange: (v: T[]) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value.includes(o)
          return (
            <button key={o} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((v) => v !== o) : [...value, o])}
              className={cn('inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm', on ? 'border-accent bg-accent-soft font-semibold' : 'border-border bg-card hover:bg-input')}>
              {on && <Check className="size-3.5" aria-hidden />}{titleCase(o)}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
/** A colour dot. Pass `color` for a base colour, or `hex` and `name` for an exact shade. */
export const Swatch = ({ color, hex, name, className }: { color?: ColorKey; hex?: string; name?: string; className?: string }) => {
  const label = name ?? (color ? COLORS[color].label : 'Colour')
  return <span className={cn('inline-block size-4 shrink-0 rounded-full border border-black/20 dark:border-white/30', className)} style={{ background: hex ?? (color ? COLORS[color].hex : '#999') }} role="img" aria-label={label} title={label} />
}
export function ColorMultiPicker({ legend, value, onChange }: { legend: string; value: ColorKey[]; onChange: (v: ColorKey[]) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {COLOR_KEYS.map((c) => {
          const on = value.includes(c)
          return (
            <button key={c} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((v) => v !== c) : [...value, c])}
              className={cn('inline-flex h-9 items-center gap-2 rounded-full border px-3 text-sm', on ? 'border-accent bg-accent-soft font-semibold' : 'border-border bg-card hover:bg-input')}>
              <Swatch color={c} />{COLORS[c].label}{on && <Check className="size-3.5" aria-hidden />}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
