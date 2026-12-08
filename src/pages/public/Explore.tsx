import { CalendarDays, Dices, Lock, PersonStanding, Plus, Save, Shirt, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Badge, Card } from '@/components/ui/card'
import { Modal } from '@/components/ui/dialog'
import { Field, Select } from '@/components/ui/field'
import { COLORS } from '@/constants/colors'
import { CATEGORIES, CATEGORY_KEYS, OCCASIONS, titleCase, type Category, type Occasion } from '@/constants/wardrobe'
import { GarmentTile, MannequinFigure } from '@/features/explore/Garment'
import { SAMPLE_LOOKS, SAMPLE_WARDROBE, sampleById } from '@/features/explore/sample'
import { recommend, type RecommendationResult } from '@/services/recommendation.service'
import { useAuth } from '@/store/auth.store'
import { cn } from '@/utils/cn'
import { addDays, formatDate, startOfWeek, todayISO } from '@/utils/date'

const TABS = [['wardrobe', 'Wardrobe', Shirt], ['studio', 'Outfit Studio', PersonStanding], ['suggestions', 'Suggestions', Sparkles], ['planner', 'Planner', CalendarDays]] as const
type Tab = (typeof TABS)[number][0]

/** Shown whenever a preview visitor tries to use a feature rather than look at it. */
function LoginGate({ what, onClose }: { what: string; onClose: () => void }) {
  const signedIn = useAuth((s) => !!s.session)
  return (
    <Modal open onClose={onClose} title={signedIn ? 'Use this in your own wardrobe' : 'Log in to try this'} description={`${what} works with your own clothes, so it needs an account. This preview is only a sample and nothing here is saved.`}>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Keep looking around</Button>
        {signedIn ? <Button asChild><Link to="/app">Open my wardrobe</Link></Button> : (
          <>
            <Button asChild variant="outline"><Link to="/login">Log in</Link></Button>
            <Button asChild><Link to="/register">Create free account</Link></Button>
          </>
        )}
      </div>
    </Modal>
  )
}

function WardrobeTab({ gate }: { gate: (what: string) => void }) {
  const [category, setCategory] = useState<Category | ''>('')
  const items = SAMPLE_WARDROBE.filter((i) => !category || i.category === category)
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
          {([['', 'All'], ...CATEGORY_KEYS.map((c) => [c, CATEGORIES[c].label])] as [Category | '', string][]).map(([v, l]) => (
            <Button key={v} size="sm" variant="outline" aria-pressed={category === v} className={cn(category === v && 'border-accent bg-accent-soft')} onClick={() => setCategory(v)}>{l}</Button>
          ))}
        </div>
        <Button size="sm" className="ml-auto" onClick={() => gate('Adding clothing')}><Plus />Add Clothing</Button>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((i) => (
          <li key={i.id}>
            <Card className="!p-3">
              <GarmentTile item={i} className="aspect-square w-full rounded-xl bg-white" />
              <p className="mt-2 truncate text-sm font-semibold">{i.name}</p>
              <p className="text-xs text-muted">{COLORS[i.primary_color].label} · {i.occasions.slice(0, 2).map(titleCase).join(', ')}</p>
            </Card>
          </li>
        ))}
      </ul>
    </>
  )
}

function StudioTab({ gate }: { gate: (what: string) => void }) {
  const [look, setLook] = useState(0)
  const items = SAMPLE_LOOKS[look].ids.map(sampleById)
  return (
    <div className="grid gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="rounded-2xl border border-border bg-white p-3"><MannequinFigure items={items} label={`Mannequin wearing the ${SAMPLE_LOOKS[look].name} look`} /></div>
      <div className="space-y-4">
        <p className="text-sm text-muted">The mannequin is an illustrated preview, not a fitting or AI try-on. In your own account you can drag clothes onto it, or arrange your photos as a flat-lay.</p>
        <div role="group" aria-label="Sample looks" className="flex flex-wrap gap-2">
          {SAMPLE_LOOKS.map((l, i) => <Button key={l.name} variant="outline" aria-pressed={look === i} className={cn(look === i && 'border-accent bg-accent-soft')} onClick={() => setLook(i)}>{l.name}</Button>)}
        </div>
        <ul className="grid grid-cols-4 gap-2">{items.map((i) => <li key={i.id}><GarmentTile item={i} className="aspect-square w-full rounded-xl border border-border bg-white" /></li>)}</ul>
        <Button onClick={() => gate('The Outfit Studio')}><PersonStanding />Build your own outfit</Button>
      </div>
    </div>
  )
}

function SuggestionsTab({ gate }: { gate: (what: string) => void }) {
  const [occasion, setOccasion] = useState<Occasion | ''>('casual')
  const [result, setResult] = useState<RecommendationResult | null>(() => recommend(SAMPLE_WARDROBE, { occasion: 'casual', season: '', scheme: '', count: 4 }))
  const run = () => setResult(recommend(SAMPLE_WARDROBE, { occasion, season: '', scheme: '', count: 4 }))
  return (
    <>
      <Card className="mb-5">
        <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); run() }}>
          <div className="min-w-48 flex-1"><Field label="Occasion"><Select value={occasion} onChange={(e) => setOccasion(e.target.value as Occasion | '')}><option value="">Any occasion</option>{OCCASIONS.map((o) => <option key={o} value={o}>{titleCase(o)}</option>)}</Select></Field></div>
          <Button type="submit"><Dices />Show outfits</Button>
        </form>
        <p className="mt-2 text-xs text-muted">These are built by the same colour and occasion rules the app uses on your own clothes, from the sample wardrobe.</p>
      </Card>
      {result?.reason ? <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted">{result.reason}</p> : (
        <div className="grid gap-4 md:grid-cols-2" aria-live="polite">
          {result?.suggestions.map((s) => (
            <Card key={s.key} className="flex flex-col gap-3" data-testid="sample-suggestion">
              <ul className="grid grid-cols-4 gap-2">{s.items.map((i) => <li key={i.id}><GarmentTile item={i} className="aspect-square w-full rounded-xl border border-border bg-white" /><span className="mt-1 block truncate text-xs">{i.name}</span></li>)}</ul>
              <div className="flex flex-wrap gap-2"><Badge>{titleCase(s.scheme)}</Badge><Badge>{occasion ? titleCase(occasion) : 'Any occasion'}</Badge></div>
              <p className="flex-1 text-sm text-muted">{s.explanation}</p>
              <Button onClick={() => gate('Saving outfits')}><Save />Save Outfit</Button>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}

function PlannerTab({ gate }: { gate: (what: string) => void }) {
  const monday = startOfWeek(todayISO())
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const plan = [0, 1, 2, null, 0, null, 2]
  return (
    <>
      <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {week.map((d, i) => {
          const look = plan[i] === null ? null : SAMPLE_LOOKS[plan[i]!]
          return (
            <li key={d}>
              <Card className="flex h-full min-w-0 flex-col gap-3 !p-3">
                <h2 className="flex items-baseline justify-between text-sm font-semibold"><span>{formatDate(d, { weekday: 'long' })}</span><span className="font-normal text-muted">{formatDate(d, { day: 'numeric', month: 'short' })}</span></h2>
                {look ? (
                  <><ul className="grid grid-cols-4 gap-1">{look.ids.map(sampleById).map((it) => <li key={it.id}><GarmentTile item={it} className="aspect-square w-full rounded-lg border border-border bg-white" /></li>)}</ul><p className="truncate text-sm font-medium">{look.name}</p></>
                ) : <Button variant="outline" className="mt-auto h-20 border-dashed" onClick={() => gate('The planner')}><Plus />Add outfit</Button>}
              </Card>
            </li>
          )
        })}
      </ol>
      <p className="mt-3 text-xs text-muted">In your account you also mark what you actually wore, which feeds your wardrobe statistics.</p>
    </>
  )
}

export function Explore() {
  const [tab, setTab] = useState<Tab>('wardrobe')
  const [gate, setGate] = useState<string | null>(null)
  const open = (what: string) => setGate(what)
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <header className="mb-6">
        <h1 className="text-3xl font-bold">Take a look around</h1>
        <p className="mt-2 max-w-2xl text-muted">Browse a sample wardrobe the way you would window-shop. Look through the clothes, try the suggestions and see the studio. Nothing is saved, and using the features on your own clothes needs a free account.</p>
      </header>
      <div className="mb-5 flex items-center gap-2 rounded-xl bg-accent-soft px-4 py-3 text-sm"><Lock className="size-4 shrink-0 text-accent-text" aria-hidden />You are viewing made-up sample clothes. Buttons that add or save something will ask you to log in.</div>
      <div role="tablist" aria-label="Preview sections" className="mb-5 flex flex-wrap gap-2">
        {TABS.map(([id, label, Icon]) => (
          <Button key={id} role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls="preview-panel" variant={tab === id ? 'primary' : 'outline'} onClick={() => setTab(id)}><Icon />{label}</Button>
        ))}
      </div>
      <div role="tabpanel" id="preview-panel" aria-labelledby={`tab-${tab}`}>
        {tab === 'wardrobe' && <WardrobeTab gate={open} />}
        {tab === 'studio' && <StudioTab gate={open} />}
        {tab === 'suggestions' && <SuggestionsTab gate={open} />}
        {tab === 'planner' && <PlannerTab gate={open} />}
      </div>
      <section className="mt-12 rounded-3xl bg-[#1f3a56] px-6 py-10 text-center text-[#f7e7ce]">
        <h2 className="text-2xl font-bold">Like what you see?</h2>
        <p className="mt-2">Build your own wardrobe in a few minutes.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3"><Button asChild><Link to="/register">Create free account</Link></Button><Button asChild variant="outline" className="!text-fg"><Link to="/login">Log in</Link></Button></div>
      </section>
      {gate && <LoginGate what={gate} onClose={() => setGate(null)} />}
    </div>
  )
}
