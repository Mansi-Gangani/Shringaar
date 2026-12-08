import { Check, ExternalLink, Gem, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { ErrorState, PageHeader, PageLoader } from '@/components/common/states'
import { Badge, Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Swatch } from '@/components/ui/chips'
import {
  ACCESSORY_STYLE, SKIN_DEPTHS, TREND_AS_OF, TREND_SOURCES, UNDERTONES, UNDERTONE_KEYS, UNDERTONE_QUESTIONS,
  analyse, checkWardrobe, rateTrends, suggestUndertone, type TrendFit, type Undertone,
} from '@/features/colour-analysis/analysis'
import { useAction, useAllItems, useProfile } from '@/hooks/queries'
import { updateProfile } from '@/services/profile.service'
import type { Profile } from '@/types'
import { cn } from '@/utils/cn'
import type { Shade } from '@/utils/color'

const ShadeList = ({ shades, label }: { shades: Shade[]; label: string }) => (
  <ul aria-label={label} className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
    {shades.map((s) => (
      <li key={s.name + s.hex} className="flex items-center gap-2 rounded-xl border border-border bg-card p-2">
        <Swatch hex={s.hex} name={s.name} className="size-8" />
        <span className="min-w-0 text-sm"><span className="block truncate font-medium">{s.name}</span><span className="text-xs text-muted">{s.hex}</span></span>
      </li>
    ))}
  </ul>
)
const FIT_TEXT: Record<TrendFit, { label: string; tip: string }> = {
  great: { label: 'Great for you', tip: 'Wear it close to your face.' },
  good: { label: 'Good with care', tip: 'Works well. Pair it with one of your best colours near your face.' },
  careful: { label: 'Wear it away from your face', tip: 'Try it as trousers, shoes or a bag, with a flattering colour on top.' },
}

function Analyser({ profile }: { profile: Profile }) {
  const [depth, setDepth] = useState<number | null>(profile.skin_tone)
  const [undertone, setUndertone] = useState<Undertone | null>(profile.undertone)
  const [answers, setAnswers] = useState<Partial<Record<(typeof UNDERTONE_QUESTIONS)[number]['id'], 'warm' | 'cool' | 'neutral'>>>({})
  const items = useAllItems()
  const save = useAction(() => updateProfile(profile.id, { skin_tone: depth, undertone }), { success: 'Colour profile saved', refresh: ['profile'] })
  const hint = suggestUndertone(answers)
  const result = depth && undertone ? analyse(depth, undertone) : null
  const trends = result ? rateTrends(result) : []
  const wardrobe = result && items.data ? checkWardrobe(items.data, result) : null
  const changed = depth !== profile.skin_tone || undertone !== profile.undertone

  return (
    <div className="space-y-6">
      <Card className="space-y-5">
        <div>
          <h2 className="font-semibold">1. Choose your skin depth</h2>
          <p className="mt-1 text-xs text-muted">Pick the swatch closest to your skin in natural daylight. Screens differ, so treat the swatches as a guide.</p>
          <div role="radiogroup" aria-label="Skin depth" className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8">
            {SKIN_DEPTHS.map((d) => (
              <button key={d.level} type="button" role="radio" aria-checked={depth === d.level} onClick={() => setDepth(d.level)}
                className={cn('flex flex-col items-center gap-1 rounded-xl border p-2 text-xs', depth === d.level ? 'border-accent bg-accent-soft font-semibold' : 'border-border hover:bg-input')}>
                <span className="relative grid size-10 place-items-center rounded-full border border-black/20" style={{ background: d.hex }}>{depth === d.level && <Check className="size-4 text-white mix-blend-difference" aria-hidden />}</span>
                {d.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <h2 className="font-semibold">2. Choose your undertone</h2>
          <p className="mt-1 text-xs text-muted">Undertone is the tint under your skin, and it stays the same when you tan.</p>
          <div role="radiogroup" aria-label="Undertone" className="mt-3 grid gap-2 sm:grid-cols-2">
            {UNDERTONE_KEYS.map((u) => (
              <button key={u} type="button" role="radio" aria-checked={undertone === u} onClick={() => setUndertone(u)}
                className={cn('rounded-xl border p-3 text-left', undertone === u ? 'border-accent bg-accent-soft' : 'border-border hover:bg-input')}>
                <span className="block text-sm font-semibold">{UNDERTONES[u].label}{undertone === u && <Check className="ml-1 inline size-3.5" aria-hidden />}</span>
                <span className="block text-xs text-muted">{UNDERTONES[u].blurb}</span>
                <span className="mt-1 block text-xs">{UNDERTONES[u].clue}</span>
              </button>
            ))}
          </div>
          <details className="mt-3 rounded-xl border border-border p-3">
            <summary className="cursor-pointer text-sm font-medium">Not sure? Answer three quick questions</summary>
            <div className="mt-3 space-y-3">
              {UNDERTONE_QUESTIONS.map((q) => (
                <fieldset key={q.id}>
                  <legend className="text-sm">{q.text}</legend>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {q.options.map(([v, text]) => (
                      <button key={v} type="button" aria-pressed={answers[q.id] === v} onClick={() => setAnswers({ ...answers, [q.id]: v })}
                        className={cn('h-9 rounded-full border px-3 text-sm', answers[q.id] === v ? 'border-accent bg-accent-soft font-semibold' : 'border-border hover:bg-input')}>{text}</button>
                    ))}
                  </div>
                </fieldset>
              ))}
              {hint && <p role="status" className="text-sm">This points to a <strong>{UNDERTONES[hint].label.toLowerCase()}</strong> undertone. <Button size="sm" variant="outline" onClick={() => setUndertone(hint)}>Use {UNDERTONES[hint].label}</Button></p>}
              <p className="text-xs text-muted">If your skin often looks slightly green or grey-gold, choose Olive instead.</p>
            </div>
          </details>
        </div>
        <Button loading={save.isPending} disabled={!depth || !undertone || !changed} onClick={() => save.mutate(undefined)}>{changed ? 'Save my colour profile' : 'Saved to your profile'}</Button>
      </Card>

      {!result ? <Card><p className="text-sm text-muted">Choose a skin depth and an undertone to see your colours.</p></Card> : (
        <>
          <Card className="space-y-3">
            <h2 className="text-lg font-semibold">{UNDERTONES[result.undertone].headline} · {SKIN_DEPTHS[result.depth - 1].label} skin</h2>
            <p className="text-sm">{UNDERTONES[result.undertone].advice}</p>
            <p className="text-xs text-muted">Colour analysis is a styling guideline, not a rule. If you love a colour that is not listed, try it with one of your best colours next to your face.</p>
          </Card>
          <Card className="space-y-4">
            <h2 className="flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-accent-text" aria-hidden />Your best clothing colours</h2>
            <ShadeList shades={result.best} label="Best clothing colours" />
            <h3 className="text-sm font-semibold">Neutrals that suit you</h3>
            <ShadeList shades={result.neutrals} label="Best neutrals" />
            <h3 className="text-sm font-semibold">Use sparingly near your face</h3>
            <ShadeList shades={result.avoid} label="Colours to use sparingly" />
          </Card>
          <Card className="space-y-4">
            <h2 className="flex items-center gap-2 font-semibold"><Gem className="size-4 text-accent-text" aria-hidden />Accessories</h2>
            <div><h3 className="mb-2 text-sm font-semibold">Jewellery metals</h3><ShadeList shades={result.metals} label="Jewellery metals" /></div>
            <div><h3 className="mb-2 text-sm font-semibold">Gemstones and stones</h3><ShadeList shades={result.gems} label="Gemstones" /></div>
            <div><h3 className="mb-2 text-sm font-semibold">Bags, belts and shoes</h3><ShadeList shades={result.bags} label="Bag and shoe colours" /></div>
            <div><h3 className="mb-2 text-sm font-semibold">Glasses frames and watch straps</h3><ShadeList shades={result.frames} label="Frame colours" /></div>
            <p className="text-sm text-muted">{ACCESSORY_STYLE[result.band]}</p>
          </Card>
          <Card className="space-y-4">
            <div>
              <h2 className="font-semibold">Trending colours for you</h2>
              <p className="mt-1 text-xs text-muted">Trend colours as of {TREND_AS_OF}, checked against your palette. Swatches show the closest shade in the colour guide, not the official Pantone value.</p>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {[...trends].sort((a, b) => ['great', 'good', 'careful'].indexOf(a.fit) - ['great', 'good', 'careful'].indexOf(b.fit)).map((t) => (
                <li key={t.name} className="flex items-start gap-3 rounded-xl border border-border bg-card p-3">
                  <Swatch hex={t.hex} name={t.name} className="mt-0.5 size-9" />
                  <div className="min-w-0 text-sm">
                    <p className="font-medium">{t.name} <span className="text-xs font-normal text-muted">{t.code}</span></p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1.5"><Badge>{FIT_TEXT[t.fit].label}</Badge>{t.kind === 'year' && <Badge>Colour of the Year</Badge>}{t.kind === 'core' && <Badge>Core neutral</Badge>}</p>
                    <p className="mt-1 text-xs text-muted">{FIT_TEXT[t.fit].tip}{t.fit !== 'great' && t.closest ? ` Closest in your palette: ${t.closest.name}.` : ''}</p>
                  </div>
                </li>
              ))}
            </ul>
            <ul className="space-y-1 text-xs text-muted">
              {TREND_SOURCES.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">{s.label}<ExternalLink className="size-3" aria-hidden /></a></li>)}
            </ul>
          </Card>
          <Card className="space-y-2">
            <h2 className="font-semibold">Your wardrobe</h2>
            {!wardrobe ? <p className="text-sm text-muted">Checking your wardrobe…</p> : wardrobe.considered === 0
              ? <p className="text-sm text-muted">Add tops, one-pieces, layers or accessories to see how they match your colours.</p>
              : (
                <>
                  <p className="text-sm"><strong>{wardrobe.suits.length}</strong> of {wardrobe.considered} pieces worn near the face are in your best colours{wardrobe.careful.length ? `, and ${wardrobe.careful.length} sit close to shades that tend to be less flattering` : ''}.</p>
                  {wardrobe.suits.length > 0 && <p className="text-sm text-muted">Reach for: {wardrobe.suits.slice(0, 6).map((i, n) => <span key={i.id}>{n > 0 && ', '}<Link className="underline" to={`/app/wardrobe/${i.id}`}>{i.name}</Link></span>)}</p>}
                  {wardrobe.careful.length > 0 && <p className="text-sm text-muted">Style with care: {wardrobe.careful.slice(0, 6).map((i, n) => <span key={i.id}>{n > 0 && ', '}<Link className="underline" to={`/app/wardrobe/${i.id}`}>{i.name}</Link></span>)}</p>}
                </>
              )}
          </Card>
        </>
      )}
    </div>
  )
}

export function ColourAnalysis() {
  const profile = useProfile()
  return (
    <>
      <PageHeader title="Colour Analysis" description="Find the colours and accessories that suit your complexion, and see which trending colours work for you." />
      {profile.data ? <Analyser key={profile.data.id} profile={profile.data} /> : profile.error ? <ErrorState error={profile.error} onRetry={() => void profile.refetch()} /> : <PageLoader />}
    </>
  )
}
