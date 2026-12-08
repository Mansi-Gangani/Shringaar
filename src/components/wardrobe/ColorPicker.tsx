import { Pipette } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Swatch } from '@/components/ui/chips'
import { Select } from '@/components/ui/field'
import { COLORS } from '@/constants/colors'
import { COLOR_FAMILIES, NAMED_COLORS } from '@/constants/colorNames'
import { useSignedUrl } from '@/hooks/queries'
import { cn } from '@/utils/cn'
import { baseColorKey, dominantColors, isLight, nearestNamed, sampleColor } from '@/utils/color'
import { NO_SHADE, type ShadeValue } from '@/utils/shade'
import { readPixels } from '@/utils/image'

const FAMILY_OPTIONS = COLOR_FAMILIES.map((family, f) => ({
  family, options: NAMED_COLORS.map((c, i) => ({ c, i })).filter(({ c }) => c[2] === f),
}))

/** Choose a named shade from the full colour list, grouped by colour family. */
export function ShadeSelect({ value, onChange, optional, id, 'aria-invalid': invalid, 'aria-describedby': described }: {
  value: ShadeValue; onChange: (v: ShadeValue) => void; optional?: boolean; id?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string
}) {
  const listed = NAMED_COLORS.findIndex((c) => c[1] === value.hex && c[0] === value.name)
  const current = !value.hex ? '' : listed >= 0 ? String(listed) : 'custom'
  return (
    <Select id={id} aria-invalid={invalid} aria-describedby={described} value={current} onChange={(e) => {
      const v = e.target.value
      if (v === 'custom') return
      if (v === '') return onChange(NO_SHADE)
      const [name, hex] = NAMED_COLORS[Number(v)]
      onChange({ key: baseColorKey(hex), name, hex })
    }}>
      <option value="">{optional ? 'None' : 'Choose…'}</option>
      {current === 'custom' && <option value="custom">{value.name} ({value.hex})</option>}
      {FAMILY_OPTIONS.map(({ family, options }) => (
        <optgroup key={family} label={family}>{options.map(({ c, i }) => <option key={i} value={i}>{c[0]}</option>)}</optgroup>
      ))}
    </Select>
  )
}

/** Shows the chosen shades with their names and how they count in outfit matching. */
export function ShadeSummary({ primary, secondary }: { primary: ShadeValue; secondary: ShadeValue }) {
  const row = (label: string, s: ShadeValue) => s.hex && (
    <li className="flex flex-wrap items-center gap-2">
      <Swatch hex={s.hex} name={s.name} className="size-5" />
      <span className="text-sm"><span className="text-muted">{label}:</span> <strong>{s.name}</strong> <span className="text-xs text-muted">{s.hex}</span></span>
      {s.key && <span className="text-xs text-muted">· matches as {COLORS[s.key].label}</span>}
    </li>
  )
  if (!primary.hex && !secondary.hex) return null
  return <ul className="space-y-1 rounded-xl border border-border bg-card p-3" aria-label="Chosen colours">{row('Primary', primary)}{row('Secondary', secondary)}</ul>
}

export type ColorTarget = 'primary' | 'secondary'

/**
 * Finds the main colours in the item's photo and lets you tap a spot on the photo to pick that exact colour.
 * Everything happens in the browser. Works best on a photo with the background removed.
 */
export function PhotoColors({ file, storedPath, onPick, target, onTarget }: {
  file: File | null; storedPath?: string | null; onPick: (target: ColorTarget, hex: string) => void; target: ColorTarget; onTarget: (t: ColorTarget) => void
}) {
  const stored = useSignedUrl('wardrobe-images', file ? null : storedPath)
  const objectUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => { if (objectUrl) URL.revokeObjectURL(objectUrl) }, [objectUrl])
  const src = file ? objectUrl : stored.data ?? null

  const [pixels, setPixels] = useState<{ src: string; data: ImageData } | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  useEffect(() => {
    if (!src) return
    let cancelled = false
    readPixels(src).then((data) => { if (!cancelled) { setPixels({ src, data }); setFailed(null) } }, () => { if (!cancelled) setFailed(src) })
    return () => { cancelled = true }
  }, [src])
  const ready = src && pixels?.src === src ? pixels.data : null
  const found = useMemo(() => (ready ? dominantColors(ready.data, ready.width, ready.height, 5).map((c) => ({ ...c, name: nearestNamed(c.hex).name })) : []), [ready])

  const [picking, setPicking] = useState(false)
  const [hover, setHover] = useState<string | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => { if (picking && ready && canvas.current) canvas.current.getContext('2d')!.putImageData(ready, 0, 0) }, [picking, ready])
  const at = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = e.currentTarget, r = c.getBoundingClientRect()
    return sampleColor(ready!.data, ready!.width, ready!.height, ((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height, 2)
  }

  if (!src) return null
  return (
    <section aria-label="Colours in this photo" className="space-y-3 rounded-xl border border-border bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Colours in this photo</h3>
        <div role="group" aria-label="Use the picked colour for" className="flex gap-1 text-xs">
          {(['primary', 'secondary'] as const).map((t) => (
            <button key={t} type="button" aria-pressed={target === t} onClick={() => onTarget(t)}
              className={cn('h-8 rounded-full border px-3 font-medium', target === t ? 'border-accent bg-accent-soft font-semibold' : 'border-border hover:bg-input')}>{t === 'primary' ? 'Primary' : 'Secondary'}</button>
          ))}
        </div>
      </div>
      {failed === src ? <p role="status" className="text-xs text-muted">The colours of this photo could not be read, so choose a colour from the list instead.</p>
        : !ready ? <p role="status" className="text-xs text-muted">Looking at the colours…</p>
        : found.length === 0 ? <p role="status" className="text-xs text-muted">No clear clothing colour was found. Tap the photo below to pick one, or use the list.</p>
        : (
          <ul className="flex flex-wrap gap-2">
            {found.map((c) => (
              <li key={c.hex}>
                <button type="button" onClick={() => onPick(target, c.hex)} aria-label={`Use ${c.name} as the ${target} colour`}
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card px-3 text-sm hover:border-accent hover:bg-input">
                  <Swatch hex={c.hex} name={c.name} />{c.name}<span className="text-xs text-muted">{Math.round(c.share * 100)}%</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      {ready && (
        <div>
          <button type="button" aria-expanded={picking} onClick={() => setPicking(!picking)} className="inline-flex h-9 items-center gap-2 rounded-xl border border-border px-3 text-sm font-semibold hover:bg-input">
            <Pipette className="size-4" aria-hidden />{picking ? 'Close colour picker' : 'Pick a spot on the photo'}
          </button>
          {picking && (
            <div className="mt-2 space-y-2">
              <canvas ref={canvas} width={ready.width} height={ready.height} aria-label="Photo colour picker. Tap or click a spot to use its colour."
                className="mx-auto max-h-80 w-auto max-w-full cursor-crosshair touch-none rounded-lg border border-border bg-[repeating-conic-gradient(#ccc_0_25%,#fff_0_50%)] bg-[length:16px_16px]"
                onPointerMove={(e) => setHover(at(e))} onPointerLeave={() => setHover(null)}
                onPointerDown={(e) => { const hex = at(e); setHover(hex); if (hex) onPick(target, hex) }} />
              <p className="flex min-h-6 items-center justify-center gap-2 text-xs text-muted" aria-live="polite">
                {hover ? <><Swatch hex={hover} name={nearestNamed(hover).name} /><span className={cn(isLight(hover) ? 'text-fg' : 'text-fg')}>{nearestNamed(hover).name}</span><span>{hover}</span></> : 'Move over the photo, then tap to choose.'}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
